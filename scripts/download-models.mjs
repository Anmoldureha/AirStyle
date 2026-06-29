import { writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MODELS = join(__dirname, '..', 'models');

async function download(url, dest) {
  const fullPath = join(MODELS, dest);
  if (existsSync(fullPath)) {
    console.log(`  SKIP ${dest} (exists)`);
    return;
  }
  mkdirSync(dirname(fullPath), { recursive: true });
  console.log(`  DOWNLOAD ${url}`);
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  writeFileSync(fullPath, buf);
  console.log(`  OK ${dest} (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
}

async function copyWasm() {
  const wasmSrc = join(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
  const wasmDest = join(MODELS, 'wasm');
  mkdirSync(wasmDest, { recursive: true });

  const files = [
    'vision_wasm_internal.js',
    'vision_wasm_internal.wasm',
    'vision_wasm_module_internal.js',
    'vision_wasm_module_internal.wasm',
    'vision_wasm_nosimd_internal.js',
    'vision_wasm_nosimd_internal.wasm',
  ];

  for (const f of files) {
    const src = join(wasmSrc, f);
    const dst = join(wasmDest, f);
    if (existsSync(dst)) continue;
    copyFileSync(src, dst);
    console.log(`  COPY wasm/${f}`);
  }
}

async function main() {
  console.log('Downloading model files...\n');

  await download(
    'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
    'gesture_recognizer.task'
  );
  await download(
    'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
    'blaze_face_short_range.tflite'
  );

  console.log('\nCopying WASM files from node_modules...\n');
  copyWasm();

  console.log('\nDone!');
}

main().catch(console.error);
