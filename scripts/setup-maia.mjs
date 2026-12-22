import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const pin = JSON.parse(await fs.readFile('web/src/engine/maiaModel.json', 'utf8'));
const valid = bytes => bytes.length === pin.bytes && createHash('sha256').update(bytes).digest('hex') === pin.sha256;
const MODEL_SRC = path.resolve('node_modules/maia3-js/models/maia3_5m.onnx');
const MODEL_FALLBACK_URL =
  'https://huggingface.co/cemoss17/maia3-onnx/resolve/' + pin.revision + '/maia3_5m.onnx';
const MODEL_OUT = path.resolve('web/public/models/maia3_5m.onnx');

const ORT_DIST = path.resolve('node_modules/onnxruntime-web/dist');
const ORT_OUT = path.resolve('web/public/ort');
const MAX_ASSET_BYTES = 24 * 1024 * 1024;

async function ensureModel() {
  await fs.mkdir(path.dirname(MODEL_OUT), { recursive: true });
  if (existsSync(MODEL_OUT) && valid(await fs.readFile(MODEL_OUT))) return;
  let bytes;
  if (existsSync(MODEL_SRC)) {
    bytes = await fs.readFile(MODEL_SRC);
  } else {
    const res = await fetch(MODEL_FALLBACK_URL);
    if (!res.ok) throw new Error('Maia-3 HTTP ' + res.status);
    bytes = Buffer.from(await res.arrayBuffer());
  }
  if (!valid(bytes)) throw new Error('Maia-3 5M SHA-256 mismatch');
  await fs.writeFile(MODEL_OUT, bytes);
  console.log('Maia-3 5M SHA-256 verified');
}

async function ensureOrtWasm() {
  await fs.rm(ORT_OUT, { recursive: true, force: true });
  await fs.mkdir(ORT_OUT, { recursive: true });
  const entries = await fs.readdir(ORT_DIST);
  let copied = 0;

  for (const file of entries) {
    if (!file.startsWith('ort-wasm')) continue;
    if (!file.endsWith('.wasm') && !file.endsWith('.mjs')) continue;
    // Cloudflare 25 MiB sınırını ve gereksiz varyantları (asyncify, jsep, jspi) hariç tut
    if (file.includes('asyncify') || file.includes('jsep') || file.includes('jspi')) continue;

    const src = path.join(ORT_DIST, file);
    const st = await fs.stat(src);
    if (st.size >= MAX_ASSET_BYTES) continue;

    await fs.copyFile(src, path.join(ORT_OUT, file));
    copied += 1;
  }

  if (copied === 0) {
    throw new Error('onnxruntime-web WASM dosyaları kopyalanamadı.');
  }
  console.log(`ONNX Runtime Web hazır: ${copied} dosya /ort/ altına kopyalandı.`);
}

async function main() {
  if (!process.argv.includes('--runtime-only')) await ensureModel();
  await ensureOrtWasm();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
