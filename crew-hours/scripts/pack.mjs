// Packs public/ into the Worker, so a deploy is one upload with nothing else to keep in step.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const root = new URL('../public/', import.meta.url);
const files = {};
for (const name of readdirSync(root, { recursive: true }).sort()) {
  const type = TYPES[extname(name)];
  if (!type) continue;
  const bytes = readFileSync(new URL(name, root));
  files[`/${name}`] = { type, etag: `"${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}"`, body: bytes.toString('base64') };
}
writeFileSync(new URL('../src/files.gen.js', import.meta.url), `// Made by scripts/pack.mjs. Do not edit.\nexport default ${JSON.stringify(files, null, 1)};\n`);
