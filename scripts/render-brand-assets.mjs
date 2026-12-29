import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const faviconSvg = fs.readFileSync(path.join(publicDir, 'favicon.svg'));

function buildIco(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6 + count * 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  let offset = headerSize;
  const chunks = [header];

  for (let i = 0; i < count; i++) {
    const { size, buffer } = pngBuffers[i];
    const entryOffset = 6 + i * 16;
    header.writeUInt8(size === 256 ? 0 : size, entryOffset);
    header.writeUInt8(size === 256 ? 0 : size, entryOffset + 1);
    header.writeUInt8(0, entryOffset + 2);
    header.writeUInt8(0, entryOffset + 3);
    header.writeUInt16LE(1, entryOffset + 4);
    header.writeUInt16LE(32, entryOffset + 6);
    header.writeUInt32LE(buffer.length, entryOffset + 8);
    header.writeUInt32LE(offset, entryOffset + 12);
    offset += buffer.length;
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

// Dela Gothic One, already converted to outlines so the image doesn't depend on installed fonts.
const lettering = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'og-lettering.json'), 'utf8'));
const { 'doomlabs.cc': domain, ...headline } = lettering;

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#F8B4C2"/>
  <rect y="560" width="1200" height="70" fill="#FF6558"/>
  <g transform="translate(1040 -4)" stroke="#C41E38" stroke-linejoin="round" stroke-linecap="round">
    <path d="M42 -30V6C42 40 20 52 24 82C28 110 46 104 42 134" stroke-width="10"/>
    <path d="M42 172L22 134Q34 142 42 136Q50 142 62 134Z" fill="#C41E38" stroke-width="5"/>
  </g>
  <g fill="#1E2030">${Object.values(headline).map((d) => `<path d="${d}"/>`).join('')}<path d="${domain}"/></g>
  <clipPath id="edge"><rect width="1200" height="560"/></clipPath>
  <g clip-path="url(#edge)">
    <g transform="translate(742 173) scale(4.3)">
      <path d="M17 22C29 23 38 30 43 40L18 55C14 44 14 31 17 22ZM89 22C77 23 68 30 63 40L88 55C92 44 92 31 89 22Z" fill="#282B42" stroke="#1E2030" stroke-width="2" stroke-linejoin="round"/>
      <path d="M21 29C28 30 34 35 37 41L22 48C20 42 20 35 21 29ZM85 29C78 30 72 35 69 41L84 48C86 42 86 35 85 29Z" fill="#E87A90"/>
      <ellipse cx="53" cy="69" rx="39" ry="32" fill="#F6F2EA" stroke="#1E2030" stroke-width="3.2"/>
      <g fill="#F29EB0"><ellipse cx="24" cy="78" rx="6.2" ry="3.6"/><ellipse cx="82" cy="78" rx="6.2" ry="3.6"/></g>
      <g transform="translate(-5 -2)">
        <g fill="#9E1428"><ellipse cx="36.5" cy="68" rx="8.6" ry="10.2"/><ellipse cx="69.5" cy="68" rx="8.6" ry="10.2"/></g>
        <g fill="#FFFFFF"><circle cx="33.2" cy="64" r="3.2"/><circle cx="39" cy="72" r="1.4"/><circle cx="66.2" cy="64" r="3.2"/><circle cx="72" cy="72" r="1.4"/></g>
        <path d="M44 78Q48.5 83 53 78.5Q57.5 83 62 78" stroke="#1E2030" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M57 80.5L59 85.5L61 79.5Z" fill="#FFFFFF" stroke="#1E2030" stroke-width="1.2" stroke-linejoin="round"/>
      </g>
    </g>
  </g>
  <g transform="translate(742 173) scale(4.3)" fill="#F6F2EA" stroke="#1E2030" stroke-width="3.2" stroke-linecap="round">
    <rect x="9" y="81" width="23" height="17" rx="8.5"/><rect x="74" y="81" width="23" height="17" rx="8.5"/>
    <path d="M17 97V92.5M24 97V92.5M82 97V92.5M89 97V92.5" stroke-width="2.4"/>
  </g>
</svg>`;

async function main() {
  const png16 = await sharp(faviconSvg).resize(16, 16).png().toBuffer();
  const png32 = await sharp(faviconSvg).resize(32, 32).png().toBuffer();
  const png64 = await sharp(faviconSvg).resize(64, 64).png().toBuffer();
  const png180 = await sharp(faviconSvg).resize(180, 180).png().toBuffer();
  const png512 = await sharp(faviconSvg).resize(512, 512).png().toBuffer();

  fs.writeFileSync(path.join(publicDir, 'favicon-32.png'), png32);
  fs.writeFileSync(path.join(publicDir, 'favicon-64.png'), png64);
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png180);
  fs.writeFileSync(path.join(publicDir, 'brand', 'doomlabs-icon-512.png'), png512);
  fs.writeFileSync(
    path.join(publicDir, 'favicon.ico'),
    buildIco([
      { size: 16, buffer: png16 },
      { size: 32, buffer: png32 },
    ]),
  );

  await sharp(Buffer.from(ogSvg)).png({ compressionLevel: 9 }).toFile(path.join(publicDir, 'og-image.png'));
  console.log('[brand] generated favicon.ico, favicon-32/64.png, apple-touch-icon.png, doomlabs-icon-512.png, and og-image.png');
}

main();
