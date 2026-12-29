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

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#0B0E17"/>
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="#121726" stroke="#252E47" stroke-width="2"/>
  <g opacity="0.22" fill="#94A3B8">
    <circle cx="96" cy="96" r="2.2"/><circle cx="136" cy="96" r="2.2"/><circle cx="176" cy="96" r="2.2"/>
    <circle cx="96" cy="136" r="2.2"/><circle cx="136" cy="136" r="2.2"/><circle cx="176" cy="136" r="2.2"/>
    <circle cx="1024" cy="494" r="2.2"/><circle cx="1064" cy="494" r="2.2"/><circle cx="1104" cy="494" r="2.2"/>
    <circle cx="1024" cy="534" r="2.2"/><circle cx="1064" cy="534" r="2.2"/><circle cx="1104" cy="534" r="2.2"/>
  </g>
  <rect x="88" y="138" width="244" height="244" rx="54" fill="#171D30" stroke="#2D3754" stroke-width="2"/>
  <g transform="translate(106 154) scale(1.76)">
    <path d="M88 83Q105 81 105 64" stroke="#C41E38" stroke-width="5.4" stroke-linecap="round"/>
    <path d="M105 51L113.5 65.5L105 62.5L96.5 65.5Z" fill="#C41E38"/>
    <path d="M17 22C29 23 38 30 43 40L18 55C14 44 14 31 17 22Z" fill="#282B42" stroke="#535A82" stroke-width="2" stroke-linejoin="round"/>
    <path d="M89 22C77 23 68 30 63 40L88 55C92 44 92 31 89 22Z" fill="#282B42" stroke="#535A82" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 29C28 30 34 35 37 41L22 48C20 42 20 35 21 29Z" fill="#E87A90"/>
    <path d="M85 29C78 30 72 35 69 41L84 48C86 42 86 35 85 29Z" fill="#E87A90"/>
    <ellipse cx="53" cy="69" rx="39" ry="32" fill="#F6F2EA" stroke="#1E2030" stroke-width="3.2"/>
    <ellipse cx="24" cy="78" rx="6.2" ry="3.6" fill="#F29EB0"/>
    <ellipse cx="82" cy="78" rx="6.2" ry="3.6" fill="#F29EB0"/>
    <ellipse cx="36.5" cy="68" rx="8.6" ry="10.2" fill="#9E1428"/>
    <ellipse cx="69.5" cy="68" rx="8.6" ry="10.2" fill="#9E1428"/>
    <circle cx="33.2" cy="64" r="3.2" fill="#FFFFFF"/>
    <circle cx="39" cy="72" r="1.4" fill="#FFFFFF"/>
    <circle cx="66.2" cy="64" r="3.2" fill="#FFFFFF"/>
    <circle cx="72" cy="72" r="1.4" fill="#FFFFFF"/>
    <path d="M44 78Q48.5 83 53 78.5Q57.5 83 62 78" stroke="#1E2030" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M57 80.5L59 85.5L61 79.5Z" fill="#FFFFFF" stroke="#1E2030" stroke-width="1.2" stroke-linejoin="round"/>
  </g>
  <rect x="386" y="150" width="236" height="36" rx="18" fill="#1D2338" stroke="#364163" stroke-width="1.5"/>
  <circle cx="408" cy="168" r="5" fill="#C41E38"/>
  <text x="424" y="174" fill="#CBD5E1" font-family="Segoe UI, system-ui, sans-serif" font-size="15" font-weight="600" letter-spacing="1.2">INDEPENDENT MOBILE LAB</text>
  <text x="386" y="274" fill="#F8FAFC" font-family="Segoe UI, system-ui, sans-serif" font-size="82" font-weight="800" letter-spacing="-2.5">doomlabs<tspan fill="#C41E38">.cc</tspan></text>
  <text x="386" y="334" fill="#94A3B8" font-family="Segoe UI, system-ui, sans-serif" font-size="30" font-weight="500">Privacy-first native apps for iOS &amp; Android.</text>
  <g transform="translate(386 382)">
    <rect width="170" height="48" rx="14" fill="#1A2136" stroke="#303C5E" stroke-width="1.5"/>
    <circle cx="24" cy="24" r="6" fill="#F1403C"/>
    <text x="42" y="30" fill="#F1F5F9" font-family="Segoe UI, system-ui, sans-serif" font-size="20" font-weight="700">Sanka</text>
  </g>
  <g transform="translate(574 382)">
    <rect width="154" height="48" rx="14" fill="#1A2136" stroke="#303C5E" stroke-width="1.5"/>
    <circle cx="24" cy="24" r="6" fill="#448AFF"/>
    <text x="42" y="30" fill="#F1F5F9" font-family="Segoe UI, system-ui, sans-serif" font-size="20" font-weight="700">Piks</text>
  </g>
  <g transform="translate(746 382)">
    <rect width="210" height="48" rx="14" fill="#1A2136" stroke="#303C5E" stroke-width="1.5"/>
    <circle cx="24" cy="24" r="6" fill="#10B981"/>
    <text x="42" y="30" fill="#F1F5F9" font-family="Segoe UI, system-ui, sans-serif" font-size="20" font-weight="700">Zero-Trust</text>
  </g>
  <text x="88" y="544" fill="#64748B" font-family="Segoe UI, system-ui, sans-serif" font-size="20" font-weight="600">https://doomlabs.cc</text>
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
