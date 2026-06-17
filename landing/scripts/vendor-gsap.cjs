"use strict";

/**
 * Copies GSAP + ScrollTrigger min builds from node_modules into js/vendor/
 * so index.html can load them without a bundler or CDN.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dist = path.join(root, "node_modules", "gsap", "dist");
const outDir = path.join(root, "js", "vendor");

const files = ["gsap.min.js", "ScrollTrigger.min.js"];

function main() {
  if (!fs.existsSync(dist)) {
    console.warn(
      "[vendor-gsap] Skip: node_modules/gsap not found (run npm install)."
    );
    return;
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const file of files) {
    fs.copyFileSync(path.join(dist, file), path.join(outDir, file));
  }
  console.log("[vendor-gsap] Copied GSAP + ScrollTrigger → js/vendor/");
}

main();
