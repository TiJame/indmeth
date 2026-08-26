// Regenerates the IndMeth logo assets (SVGs, favicons, apple touch icon)
// from a single set of polygon coordinates, so the mark stays pixel-consistent
// across every surface (browser tab, PWA icon, brand kit exports).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import pngToIcoModule from "png-to-ico";

const pngToIco = pngToIcoModule.default || pngToIcoModule;
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const PALETTE = {
  light: { m: "#0D1B2A", iTop: "#08969C", iBottom: "#0D1B2A", chamfer: "#08969C" },
  dark: { m: "#F2F4F7", iTop: "#08969C", iBottom: "#F2F4F7", chamfer: "#08969C" },
  teal: { m: "#FFFFFF", iTop: "#FFFFFF", iBottom: "#0D1B2A", chamfer: "#0D1B2A" },
};

function markGroup(c, transform) {
  return `<g transform="${transform}">
    <polygon points="60,20 115,20 95,150 40,150" fill="${c.iTop}" />
    <polygon points="85,165 140,165 110,340 55,340" fill="${c.iBottom}" />
    <polygon points="180,300 180,55 225,20 320,340 225,340" fill="${c.m}" />
    <polygon points="180,340 180,300 225,340" fill="${c.chamfer}" />
    <polygon points="320,340 415,20 460,55 460,340" fill="${c.m}" />
  </g>`;
}

function markOnly(variant) {
  const c = PALETTE[variant];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 360">\n  ${markGroup(c, "")}\n</svg>`;
}

function tile(variant, bg, size = 512, radius = 0.21, markWidthRatio = 0.62) {
  const c = PALETTE[variant];
  const markW = size * markWidthRatio;
  const scale = markW / 460;
  const markH = 360 * scale;
  const x = (size - markW) / 2;
  const y = (size - markH) / 2;
  const rx = size * radius;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${rx}" fill="${bg}" />
  ${markGroup(c, `translate(${x},${y}) scale(${scale})`)}
</svg>`;
}

async function main() {
  const brandDir = path.join(ROOT, "public/brand");
  fs.mkdirSync(brandDir, { recursive: true });

  fs.writeFileSync(path.join(brandDir, "mark-light.svg"), markOnly("light"));
  fs.writeFileSync(path.join(brandDir, "mark-dark.svg"), markOnly("dark"));
  fs.writeFileSync(path.join(brandDir, "mark-teal.svg"), markOnly("teal"));

  const tileLight = tile("light", "#FFFFFF");
  const tileNavy = tile("dark", "#0D1B2A");
  const tileTeal = tile("teal", "#08969C");

  fs.writeFileSync(path.join(brandDir, "icon-tile-light.svg"), tileLight);
  fs.writeFileSync(path.join(brandDir, "icon-tile-navy.svg"), tileNavy);
  fs.writeFileSync(path.join(brandDir, "icon-tile-teal.svg"), tileTeal);

  fs.writeFileSync(path.join(ROOT, "src/app/icon.svg"), tile("dark", "#0D1B2A", 512, 0.22, 0.62));

  const appleSvg = tile("dark", "#0D1B2A", 512, 0, 0.58);
  await sharp(Buffer.from(appleSvg)).resize(180, 180).png().toFile(path.join(ROOT, "src/app/apple-icon.png"));

  const sizes = [16, 32, 48, 192, 512];
  for (const size of sizes) {
    await sharp(Buffer.from(tileNavy))
      .resize(size, size)
      .png()
      .toFile(path.join(brandDir, `favicon-${size}.png`));
  }

  await sharp(Buffer.from(tile("dark", "#0D1B2A", 512, 0, 0.5)))
    .resize(512, 512)
    .png()
    .toFile(path.join(brandDir, "icon-maskable-512.png"));
  await sharp(Buffer.from(tileNavy)).resize(192, 192).png().toFile(path.join(brandDir, "icon-192.png"));
  await sharp(Buffer.from(tileNavy)).resize(512, 512).png().toFile(path.join(brandDir, "icon-512.png"));

  const icoBuffer = await pngToIco([
    path.join(brandDir, "favicon-16.png"),
    path.join(brandDir, "favicon-32.png"),
    path.join(brandDir, "favicon-48.png"),
  ]);
  fs.writeFileSync(path.join(ROOT, "src/app/favicon.ico"), icoBuffer);

  console.log("Brand assets generated.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
