// Generates the PWA icons in public/icons from one SVG. Needs sharp: npx -y -p sharp node scripts/make-icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const flame = (s) => `
  <g transform="translate(${256 - 256 * s} ${256 - 256 * s}) scale(${s})">
    <circle cx="256" cy="256" r="150" fill="none" stroke="#fff" stroke-width="30"/>
    <path fill="#fff" d="M262 150c38 46 74 80 74 132a80 80 0 0 1-160 0c0-34 20-58 36-80 6 26 20 42 38 46-8-40 0-70 12-98z"/>
  </g>`;

const svg = (s, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fbbf24"/><stop offset="0.5" stop-color="#f97316"/><stop offset="1" stop-color="#c2410c"/>
  </linearGradient></defs>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#g)"/>
  ${flame(s)}
</svg>`;

fs.mkdirSync("public/icons", { recursive: true });
const jobs = [
  ["icon-192.png", 192, svg(0.82, false)],
  ["icon-512.png", 512, svg(0.82, false)],
  ["icon-maskable-512.png", 512, svg(0.62, false)],
  ["apple-touch-icon.png", 180, svg(0.82, false)],
  ["logo-rounded.png", 256, svg(0.82, true)],
];
for (const [name, size, src] of jobs) {
  await sharp(Buffer.from(src)).resize(size, size).png().toFile(`public/icons/${name}`);
}
console.log("icons written");
