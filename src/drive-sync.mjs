import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { BRAND } from "../brand.config.mjs";

function loadDriveConfig() {
  const candidates = [
    path.join(BRAND.root, "drive.config.json"),
    path.resolve(BRAND.root, "..", "drive.config.json")
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf8"));
    }
  }
  throw new Error(
    "drive.config.json bulunamadı. Lütfen kök dizindeki drive.config.json dosyasını kontrol edin."
  );
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// PowerShell single-quoted strings are fully literal; the only escape is doubling the quote.
// This keeps paths with spaces, $, `, ", ( ) etc. intact.
function psQuote(arg) {
  return `'${String(arg).replace(/'/g, "''")}'`;
}

function execGdriveOnce(args) {
  // ErrorActionPreference=Stop makes a missing `gdrive` a terminating error (non-zero exit);
  // otherwise $LASTEXITCODE stays empty and `exit` would report success.
  const command = `$ErrorActionPreference = 'Stop'; & gdrive ${args.map(psQuote).join(" ")}; exit $LASTEXITCODE`;
  return execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function parseItemList(raw) {
  const parsed = JSON.parse(raw || "[]");
  return Array.isArray(parsed) ? parsed : parsed.files || [];
}

function runGdrive(args, maxRetries = 4) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return execGdriveOnce(args);
    } catch (err) {
      const stderr = String(err.stderr || err.message || "");
      if (stderr.includes("CommandNotFoundException")) {
        throw new Error(
          "'gdrive' komutu bulunamadı. gdrive CLI'ı kurup PATH'e ekleyin ya da drive.config.json içinde " +
            "'localMountPath' (veya CREATOROS_DRIVE_PATH ortam değişkeni) ile yerel Google Drive klasörünü belirtin."
        );
      }
      const isRateLimit =
        stderr.includes("RATE_LIMIT_EXCEEDED") ||
        stderr.includes("rateLimitExceeded") ||
        stderr.includes("userRateLimitExceeded") ||
        stderr.includes("429");
      if (isRateLimit && attempt < maxRetries) {
        const waitMs = 2500 * Math.pow(2, attempt);
        sleepSync(waitMs);
        continue;
      }
      throw new Error(stderr.trim() || err.message);
    }
  }
}

function listFolderItemsMap(folderId) {
  const listJson = runGdrive(["readonly", "ls", folderId, "--max", "200", "--json"]);
  const items = parseItemList(listJson);
  const map = new Map();
  for (const item of items) {
    if (!item.trashed) map.set(item.name, item);
  }
  return map;
}

function ensureDriveSubfolder(name, parentId, cachedMap = null) {
  const map = cachedMap || listFolderItemsMap(parentId);
  const existing = map.get(name);
  if (existing && existing.mimeType === "application/vnd.google-apps.folder") {
    return existing.id;
  }

  runGdrive(["mutate", "mkdir", name, "--parent", parentId]);
  const refreshed = listFolderItemsMap(parentId);
  const created = refreshed.get(name);
  if (!created) {
    throw new Error(`Drive klasörü oluşturulamadı: ${name}`);
  }
  return created.id;
}

function upsertDriveFile(localFilePath, parentId, existingMap) {
  const fileName = path.basename(localFilePath);
  const existing = existingMap.get(fileName);

  if (existing) {
    runGdrive(["mutate", "update", existing.id, localFilePath]);
    return { id: existing.id, action: "updated", name: fileName };
  }

  runGdrive(["mutate", "upload", localFilePath, "--parent", parentId]);
  return { id: null, action: "uploaded", name: fileName };
}

function isRenderArtifact(name) {
  return /^\d+\.png$/i.test(name) || /\.pdf$/i.test(name) || name === "caption.txt";
}

function copyDirRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const srcNames = new Set(fs.readdirSync(srcDir));
  for (const name of fs.readdirSync(destDir)) {
    const destPath = path.join(destDir, name);
    if (isRenderArtifact(name) && !srcNames.has(name) && fs.statSync(destPath).isFile()) {
      fs.rmSync(destPath, { force: true });
    }
  }
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Syncs `output/<slug>/` to Google Drive `01_Carousels/01_Ready/<slug>/`
 * Uses local Drive Stream path if configured, otherwise uses `gdrive` CLI + drive.config.json IDs.
 * Slide PNGs/PDFs/captions left on Drive from an older, longer render are removed in local-stream
 * mode and reported back as `stale` in gdrive-api mode.
 */
export async function pushRenderToDrive(slug, outputRoot = path.join(BRAND.root, "output")) {
  const slugLocalDir = path.join(outputRoot, slug);
  if (!fs.existsSync(slugLocalDir)) {
    throw new Error(`Önce render alınmalı; yerel çıktı bulunamadı: ${slugLocalDir}`);
  }

  const config = loadDriveConfig();
  const localMount = process.env.CREATOROS_DRIVE_PATH || config.localMountPath;

  if (localMount && fs.existsSync(localMount)) {
    const targetDir = path.join(localMount, "01_Carousels", "01_Ready", slug);
    copyDirRecursive(slugLocalDir, targetDir);
    return {
      mode: "local-stream",
      destination: targetDir
    };
  }

  const rendersFolderId = config.folders.carousels?.ready || config.folders.renders;
  const slugDriveId = ensureDriveSubfolder(slug, rendersFolderId);
  const slugFolderMap = listFolderItemsMap(slugDriveId);
  const uploaded = [];

  const stale = [];

  for (const entry of fs.readdirSync(slugLocalDir, { withFileTypes: true })) {
    const entryPath = path.join(slugLocalDir, entry.name);
    if (entry.isDirectory()) {
      const subId = ensureDriveSubfolder(entry.name, slugDriveId, slugFolderMap);
      const subMap = listFolderItemsMap(subId);
      const localFiles = fs.readdirSync(entryPath);
      for (const file of localFiles) {
        const filePath = path.join(entryPath, file);
        if (fs.statSync(filePath).isFile()) {
          const res = upsertDriveFile(filePath, subId, subMap);
          uploaded.push(`${entry.name}/${res.name} (${res.action})`);
        }
      }
      for (const remoteName of subMap.keys()) {
        if (isRenderArtifact(remoteName) && !localFiles.includes(remoteName)) {
          stale.push(`${entry.name}/${remoteName}`);
        }
      }
    } else if (entry.isFile()) {
      const res = upsertDriveFile(entryPath, slugDriveId, slugFolderMap);
      uploaded.push(`${res.name} (${res.action})`);
    }
  }

  return {
    mode: "gdrive-api",
    folderId: slugDriveId,
    url: `https://drive.google.com/drive/folders/${slugDriveId}`,
    files: uploaded,
    stale
  };
}

/**
 * Pulls brand fonts, avatar, and mascot PNGs from Drive `00_Brand_Assets` into local `assets/`.
 * Useful when cloning lightweight public repos without binary assets committed.
 */
export async function pullAssetsFromDrive() {
  const config = loadDriveConfig();
  let count = 0;

  function downloadFolderFiles(folderId, targetDir) {
    fs.mkdirSync(targetDir, { recursive: true });
    const raw = runGdrive(["readonly", "ls", folderId, "--max", "100", "--json"]);
    const items = parseItemList(raw);
    for (const item of items) {
      if (item.trashed || item.mimeType === "application/vnd.google-apps.folder") continue;
      const outPath = path.join(targetDir, item.name);
      if (!fs.existsSync(outPath)) {
        runGdrive(["readonly", "download", item.id, "--out", outPath]);
        count++;
      }
    }
  }

  const brand = config.folders.brandAssets;
  downloadFolderFiles(brand.root, path.join(BRAND.root, "assets"));
  downloadFolderFiles(brand.fonts, path.join(BRAND.root, "assets", "fonts"));
  downloadFolderFiles(brand.mascot, path.join(BRAND.root, "assets", "images", "kidiman"));

  return { downloaded: count };
}
