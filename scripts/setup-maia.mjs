import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const MODEL_SRC = path.resolve('node_modules/maia3-js/models/maia3_5m.onnx');
const MODEL_FALLBACK_URL =
  'https://huggingface.co/cemoss17/maia3-onnx/resolve/main/maia3_5m.onnx';
const MODEL_OUT = path.resolve('web/public/models/maia3_5m.onnx');

const ORT_DIST = path.resolve('node_modules/onnxruntime-web/dist');
const ORT_OUT = path.resolve('web/public/ort');
const MAX_ASSET_BYTES = 24 * 1024 * 1024;

async function ensureModel() {
  await fs.mkdir(path.dirname(MODEL_OUT), { recursive: true });
  if (existsSync(MODEL_OUT)) {
    const st = await fs.stat(MODEL_OUT);
    if (st.size > 15 * 1024 * 1024 && st.size < MAX_ASSET_BYTES) {
      console.log(`Maia-3 modeli zaten hazır: ${MODEL_OUT} (${(st.size / 1e6).toFixed(1)} MB)`);
      return;
    }
  }

  if (existsSync(MODEL_SRC)) {
    await fs.copyFile(MODEL_SRC, MODEL_OUT);
    const st = await fs.stat(MODEL_OUT);
    console.log(
      `Maia-3 modeli kopyalandı: /models/maia3_5m.onnx (${(st.size / 1e6).toFixed(1)} MB)`
    );
    return;
  }

  console.log('Maia-3 modeli HuggingFace üzerinden indiriliyor...');
  const res = await fetch(MODEL_FALLBACK_URL);
  if (!res.ok) throw new Error(`Maia-3 modeli indirilemedi: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength < 15 * 1024 * 1024) {
    throw new Error(`İndirilen Maia-3 modeli beklenenden küçük: ${buf.byteLength}`);
  }
  await fs.writeFile(MODEL_OUT, buf);
  console.log(
    `Maia-3 modeli indirildi: /models/maia3_5m.onnx (${(buf.byteLength / 1e6).toFixed(1)} MB)`
  );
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
  await ensureModel();
  await ensureOrtWasm();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
