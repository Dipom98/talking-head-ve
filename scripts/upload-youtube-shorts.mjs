#!/usr/bin/env node
/**
 * Zero-dependency YouTube Data API v3 Shorts uploader (OAuth 2.0 loopback + resumable upload + SRT captions).
 *
 * Setup (one-time):
 *   1. Place Google Cloud OAuth Desktop App JSON at .youtube-oauth/client_secret.json
 *   2. Run: node scripts/upload-youtube-shorts.mjs --auth-only
 *
 * Usage:
 *   node scripts/upload-youtube-shorts.mjs <upload-manifest.json> [--privacy private|unlisted|public] [--dry-run] [--force]
 */
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { argv, exit } from "node:process";

const args = argv.slice(2);
const authOnly = args.includes("--auth-only");
const dryRun = args.includes("--dry-run");
const force = args.includes("--force");
let privacyOverride = null;
let manifestArg = null;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--privacy" && args[i + 1]) privacyOverride = args[++i];
  else if (!a.startsWith("--") && !manifestArg) manifestArg = a;
}

if (!authOnly && !manifestArg) {
  console.error("Usage: node scripts/upload-youtube-shorts.mjs <upload-manifest.json> [--privacy private|unlisted|public] [--dry-run] [--force]");
  console.error("   or: node scripts/upload-youtube-shorts.mjs --auth-only");
  exit(1);
}

const root = resolve(".");
const oauthDir = resolve(root, ".youtube-oauth");
const clientSecretPath = resolve(oauthDir, "client_secret.json");
const tokenPath = resolve(oauthDir, "tokens.json");

let oauthCfg = null;
if (!dryRun) {
  if (!existsSync(clientSecretPath)) {
    console.error(`Missing OAuth client secret file: ${clientSecretPath}`);
    console.error("Download an OAuth 2.0 Desktop App client JSON from Google Cloud Console (YouTube Data API v3 enabled) and save it there.");
    exit(1);
  }
  const secretRaw = JSON.parse(readFileSync(clientSecretPath, "utf8"));
  oauthCfg = secretRaw.installed || secretRaw.web;
  if (!oauthCfg?.client_id || !oauthCfg?.client_secret) {
    console.error("Invalid client_secret.json format: expected 'installed' or 'web' OAuth client credentials.");
    exit(1);
  }
}

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.force-ssl",
].join(" ");

function base64url(buf) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function getAccessToken() {
  if (existsSync(tokenPath)) {
    const saved = JSON.parse(readFileSync(tokenPath, "utf8"));
    if (saved.access_token && saved.expires_at && Date.now() < saved.expires_at - 60000) {
      return saved.access_token;
    }
    if (saved.refresh_token) {
      const body = new URLSearchParams({
        client_id: oauthCfg.client_id,
        client_secret: oauthCfg.client_secret,
        refresh_token: saved.refresh_token,
        grant_type: "refresh_token",
      });
      const res = await fetch(oauthCfg.token_uri || "https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      const data = await res.json();
      if (res.ok && data.access_token) {
        const updated = {
          ...saved,
          access_token: data.access_token,
          expires_at: Date.now() + (data.expires_in || 3600) * 1000,
        };
        writeFileSync(tokenPath, JSON.stringify(updated, null, 2));
        chmodSync(tokenPath, 0o600);
        return updated.access_token;
      }
    }
  }

  // Interactive loopback PKCE flow
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  const state = base64url(randomBytes(16));

  let redirectUri = "";
  const authCode = await new Promise((resolveCode, rejectCode) => {
    const server = createServer((req, res) => {
      const u = new URL(req.url, "http://127.0.0.1");
      if (u.pathname !== "/callback") {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const err = u.searchParams.get("error");
      const gotState = u.searchParams.get("state");
      const code = u.searchParams.get("code");
      if (err || gotState !== state || !code) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(`<h2>Authorization failed: ${err || "state mismatch"}</h2>`);
        server.close();
        rejectCode(new Error(`OAuth failed: ${err || "state mismatch"}`));
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<h2>YouTube authorization complete! You can close this tab.</h2>");
      server.close();
      resolveCode(code);
    });

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      redirectUri = `http://127.0.0.1:${port}/callback`;
      const authUrl = new URL(oauthCfg.auth_uri || "https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.searchParams.set("client_id", oauthCfg.client_id);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", SCOPES);
      authUrl.searchParams.set("access_type", "offline");
      authUrl.searchParams.set("prompt", "consent");
      authUrl.searchParams.set("code_challenge", challenge);
      authUrl.searchParams.set("code_challenge_method", "S256");
      authUrl.searchParams.set("state", state);

      console.log("\nOpening browser for YouTube OAuth authorization...");
      console.log("Authorize URL:\n" + authUrl.toString() + "\n");
      spawnSync("open", [authUrl.toString()]);
    });

    setTimeout(() => {
      try { server.close(); } catch {}
      rejectCode(new Error("OAuth authorization timed out after 180s."));
    }, 180000);
  });

  const tokenRes = await fetch(oauthCfg.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: oauthCfg.client_id,
      client_secret: oauthCfg.client_secret,
      code: authCode,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok || !tokens.access_token) {
    throw new Error(`Token exchange failed: ${JSON.stringify(tokens)}`);
  }
  const saved = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    scope: tokens.scope,
    expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
  };
  writeFileSync(tokenPath, JSON.stringify(saved, null, 2));
  chmodSync(tokenPath, 0o600);
  return saved.access_token;
}

async function uploadVideo(token, item, baseDir, defaultPrivacy) {
  const videoAbs = resolve(baseDir, item.videoPath);
  if (!existsSync(videoAbs)) throw new Error(`Missing video file: ${videoAbs}`);
  const fileSize = statSync(videoAbs).size;
  const privacyStatus = privacyOverride || item.privacyStatus || defaultPrivacy || "private";

  const metadata = {
    snippet: {
      title: item.title,
      description: item.description,
      tags: item.tags || ["Shorts"],
      categoryId: String(item.categoryId || "27"),
      defaultLanguage: item.language || "en",
      defaultAudioLanguage: item.language || "en",
    },
    status: {
      privacyStatus,
      selfDeclaredMadeForKids: false,
    },
  };

  if (dryRun) {
    return { dryRun: true, videoAbs, fileSize, metadata };
  }

  const initRes = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Length": String(fileSize),
      "X-Upload-Content-Type": "video/mp4",
    },
    body: JSON.stringify(metadata),
  });

  if (!initRes.ok) {
    throw new Error(`Resumable upload init failed (${initRes.status}): ${await initRes.text()}`);
  }
  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) throw new Error("YouTube did not return a resumable upload Location header.");

  const videoBytes = readFileSync(videoAbs);
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(fileSize),
    },
    body: videoBytes,
  });

  if (!putRes.ok) {
    throw new Error(`Video upload failed (${putRes.status}): ${await putRes.text()}`);
  }
  const uploaded = await putRes.json();
  const videoId = uploaded.id;

  let captionStatus = "skipped";
  if (item.srtPath) {
    const srtAbs = resolve(baseDir, item.srtPath);
    if (existsSync(srtAbs)) {
      const boundary = "hf_srt_boundary_" + randomBytes(8).toString("hex");
      const snippetJson = JSON.stringify({
        snippet: {
          videoId,
          language: item.language || "en",
          name: "English",
          isDraft: false,
        },
      });
      const srtBody = readFileSync(srtAbs, "utf8");
      const multipart =
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${snippetJson}\r\n` +
        `--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${srtBody}\r\n` +
        `--${boundary}--\r\n`;
      const capRes = await fetch("https://www.googleapis.com/upload/youtube/v3/captions?uploadType=multipart&part=snippet", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": `multipart/related; boundary=${boundary}`,
        },
        body: multipart,
      });
      captionStatus = capRes.ok ? "uploaded" : `failed (${capRes.status}: ${await capRes.text()})`;
    }
  }

  return {
    videoId,
    url: `https://youtube.com/shorts/${videoId}`,
    studioUrl: `https://studio.youtube.com/video/${videoId}/edit`,
    privacyStatus,
    captionStatus,
  };
}

const token = dryRun ? null : await getAccessToken();
if (authOnly) {
  console.log("YouTube OAuth authorization verified and saved to .youtube-oauth/tokens.json");
  exit(0);
}

const manifestPath = resolve(manifestArg);
const manifestDir = dirname(manifestPath);
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const resultsPath = manifestPath.replace(/\.json$/i, ".results.json");
const results = existsSync(resultsPath) ? JSON.parse(readFileSync(resultsPath, "utf8")) : {};

for (const item of manifest.clips || []) {
  if (!force && results[item.id]?.videoId) {
    console.log(`[${item.id}] Already uploaded -> ${results[item.id].url} (use --force to re-upload)`);
    continue;
  }
  console.log(`[${item.id}] Uploading "${item.title}"...`);
  const out = await uploadVideo(token, item, manifestDir, manifest.defaultPrivacy || "private");
  if (!dryRun) {
    results[item.id] = out;
    writeFileSync(resultsPath, JSON.stringify(results, null, 2));
  }
  console.log(`[${item.id}] Done:`, JSON.stringify(out));
}
