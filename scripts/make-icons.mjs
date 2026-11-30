// Looply app icons ("Halka": a loop with one friend orbiting on it).
// Generates public/icons from one SVG. Needs sharp: npx -y -p sharp node scripts/make-icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const svg = (s, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbbf24"/><stop offset="0.5" stop-color="#f97316"/><stop offset="1" stop-color="#c2410c"/>
    </linearGradient>
    <mask id="m"><rect width="512" height="512" fill="#fff"/><circle cx="355" cy="157" r="62" fill="#000"/></mask>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 115 : 0}" fill="url(#g)"/>
  <g transform="translate(${256 - 256 * s} ${256 - 256 * s}) scale(${s})">
    <circle cx="256" cy="256" r="140" fill="none" stroke="#fff" stroke-width="40" mask="url(#m)"/>
    <circle cx="355" cy="157" r="34" fill="#fff"/>
  </g>
</svg>`;

fs.mkdirSync("public/icons", { recursive: true });
const jobs = [
  ["icon-192.png", 192, svg(0.86, false)],
  ["icon-512.png", 512, svg(0.86, false)],
  ["icon-maskable-512.png", 512, svg(0.66, false)], // Android crops to a circle: keep the mark inside the safe zone
  ["apple-touch-icon.png", 180, svg(0.86, false)],
  ["logo-rounded.png", 256, svg(0.86, true)],
];
for (const [name, size, src] of jobs) {
  await sharp(Buffer.from(src)).resize(size, size).png().toFile(`public/icons/${name}`);
}
console.log("icons written");
