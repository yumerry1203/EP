"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "dist");

const copyEntries = [
  "index.html",
  "inquiry.html",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  "css",
  "js",
  "fonts",
  "images"
];

const removeDir = (target) => {
  if (!fs.existsSync(target)) {
    return;
  }
  fs.rmSync(target, { recursive: true, force: true });
};

const copyPath = (from, to) => {
  const stat = fs.statSync(from);
  if (stat.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from)) {
      copyPath(path.join(from, entry), path.join(to, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};

function main() {
  removeDir(outDir);
  fs.mkdirSync(outDir, { recursive: true });

  for (const entry of copyEntries) {
    const from = path.join(root, entry);
    if (!fs.existsSync(from)) {
      console.warn(`[build] Skip missing: ${entry}`);
      continue;
    }
    copyPath(from, path.join(outDir, entry));
  }

  console.log(`[build] Output → ${outDir}`);
}

main();
