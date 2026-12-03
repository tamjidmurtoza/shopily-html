/*
 * Shopily - build the ThemeForest upload package
 * ------------------------------------------------
 * npm run package
 *
 * 1. Rebuilds the CSS (npm run build).
 * 2. Copies the template into dist/shopily-html/, leaving out
 *    development files (node_modules, .git, editor folders, desc.html ...).
 * 3. Replaces every demo photo in assets/img with its grey placeholder from
 *    assets/img-TF (same path, same size). Files without a placeholder
 *    (our own SVG icons, logos) are copied as they are and listed.
 * 4. Checks that each placeholder has the same pixel size as the original.
 * 5. Checks that every local src/href in the packaged HTML resolves.
 * 6. Zips the folder to dist/shopily-html.zip.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { execSync, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const NAME = "shopily-html";
const DIST = path.join(ROOT, "dist");
const OUT = path.join(DIST, NAME);
const IMG = path.join(ROOT, "assets", "img");
const IMG_TF = path.join(ROOT, "assets", "img-TF");

// Paths (relative to the project root) that never go into the package
const EXCLUDE = new Set([
  "node_modules",
  ".git",
  ".gitignore",
  ".prettierignore",
  ".claude",
  ".vscode",
  ".DS_Store",
  "Thumbs.db",
  "dist",
  "desc.html", // ThemeForest item description, not part of the template
  "landing", // live-preview landing page
  "assets/img", // copied separately with placeholders
  "assets/img-TF", // placeholder source
  "package-lock.json",
]);

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");

function copyTree(src, dest) {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    if (EXCLUDE.has(rel(from)) || EXCLUDE.has(entry.name)) continue;
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      copyTree(from, to);
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

function walk(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, list);
    else list.push(p);
  }
  return list;
}

// Pixel size of png / webp / jpg (null when unknown). The format is read
// from the file's magic bytes, not its extension (some .png files are JPEGs).
function imageSize(file) {
  try {
    const b = fs.readFileSync(file);
    const isPng = b.readUInt32BE(0) === 0x89504e47;
    const isWebp = b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
    const isJpg = b[0] === 0xff && b[1] === 0xd8;
    const ext = isPng ? ".png" : isWebp ? ".webp" : isJpg ? ".jpg" : "";
    if (ext === ".png") return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (ext === ".webp") {
      const f = b.toString("ascii", 12, 16);
      if (f === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (f === "VP8L") {
        const n = b.readUInt32LE(21);
        return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1];
      }
      if (f === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    }
    if (ext === ".jpg" || ext === ".jpeg") {
      let i = 2;
      while (i < b.length && b[i] === 0xff) {
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch (e) {
    /* unreadable: treated as unknown */
  }
  return null;
}

function main() {
  console.log("1/6  Building CSS ...");
  execSync("npm run build", { cwd: ROOT, stdio: "inherit" });

  console.log("2/6  Copying template files ...");
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyTree(ROOT, OUT);

  console.log("3/6  Copying images with placeholders ...");
  const noPlaceholder = [];
  const sizeMismatch = [];
  let replaced = 0;
  for (const file of walk(IMG)) {
    const r = path.relative(IMG, file);
    const dest = path.join(OUT, "assets", "img", r);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const placeholder = path.join(IMG_TF, r);
    if (fs.existsSync(placeholder)) {
      fs.copyFileSync(placeholder, dest);
      replaced++;
      if (!/\.svg$/i.test(r)) {
        const a = imageSize(file);
        const b = imageSize(placeholder);
        if (a && b && (a[0] !== b[0] || a[1] !== b[1])) {
          sizeMismatch.push(`${r}  original ${a.join("x")}  placeholder ${b.join("x")}`);
        }
      }
    } else {
      fs.copyFileSync(file, dest);
      if (!/\.svg$/i.test(r)) noPlaceholder.push(r);
    }
  }
  console.log(`     ${replaced} images replaced by placeholders`);
  if (noPlaceholder.length) {
    console.log(`     ${noPlaceholder.length} raster image(s) shipped as original (make sure they are your own work):`);
    noPlaceholder.forEach((f) => console.log("       - " + f));
  }

  console.log("4/6  Checking placeholder sizes ...");
  if (sizeMismatch.length) {
    console.log(`     WARNING: ${sizeMismatch.length} placeholder(s) differ in size from the original:`);
    sizeMismatch.forEach((f) => console.log("       - " + f));
  } else {
    console.log("     all placeholders match the original sizes");
  }

  console.log("5/6  Checking local links in packaged HTML ...");
  const missing = new Set();
  for (const file of walk(OUT).filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(file, "utf8");
    for (const m of html.matchAll(/(?:src|href)=["']([^"'#?]+)[^"']*["']/g)) {
      const u = m[1].trim();
      if (!u || /^(https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(u)) continue;
      const target = path.join(path.dirname(file), decodeURIComponent(u));
      if (!fs.existsSync(target)) missing.add(`${path.relative(OUT, file)} -> ${u}`);
    }
  }
  if (missing.size) {
    console.log(`     ERROR: ${missing.size} broken local reference(s):`);
    [...missing].slice(0, 50).forEach((m) => console.log("       - " + m));
    process.exitCode = 1;
  } else {
    console.log("     no broken references");
  }

  console.log("6/6  Creating zip ...");
  const zip = path.join(DIST, `${NAME}.zip`);
  const tar = process.platform === "win32" ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : null;
  const res = tar
    ? spawnSync(tar, ["-a", "-c", "-f", zip, "-C", DIST, NAME], { stdio: "inherit" })
    : spawnSync("zip", ["-qr", zip, NAME], { cwd: DIST, stdio: "inherit" });
  if (res.status === 0) console.log(`     ${rel(zip)}`);
  else console.log("     zip tool not available - upload the dist/" + NAME + " folder zipped manually");

  console.log(process.exitCode ? "\nPackage built WITH ERRORS (see above)." : "\nPackage ready.");
}

main();
