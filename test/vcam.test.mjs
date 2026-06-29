import assert from 'node:assert';
import { spawnSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const VCAM_WRITER_PATH = path.join(ROOT_DIR, 'native/vcam-writer/vcam-writer');

console.log('--- VCAM Unit Tests ---');

// Test 1: Binary exists
try {
  assert.ok(fs.existsSync(VCAM_WRITER_PATH), 'vcam-writer binary should exist');
  fs.accessSync(VCAM_WRITER_PATH, fs.constants.X_OK);
  console.log('✅ Test 1 Passed: vcam-writer binary exists and is executable');
} catch (e) {
  console.error('❌ Test 1 Failed:', e.message);
  process.exit(1);
}

// Test 2: RGBA to BGRA conversion (Simulating what vcam.js does)
try {
  const width = 2;
  const height = 2;
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,   // Red
    0, 255, 0, 255,   // Green
    0, 0, 255, 255,   // Blue
    255, 255, 255, 128 // White, half alpha
  ]);
  
  const bgra = new Uint8Array(width * height * 4);
  
  // Conversion logic (same as vcam.js)
  for (let i = 0; i < rgba.length; i += 4) {
    bgra[i] = rgba[i + 2];     // B
    bgra[i + 1] = rgba[i + 1]; // G
    bgra[i + 2] = rgba[i];     // R
    bgra[i + 3] = rgba[i + 3]; // A
  }

  assert.deepStrictEqual(bgra, new Uint8Array([
    0, 0, 255, 255,   // Red in BGRA
    0, 255, 0, 255,   // Green in BGRA
    255, 0, 0, 255,   // Blue in BGRA
    255, 255, 255, 128 // White in BGRA
  ]));
  console.log('✅ Test 2 Passed: RGBA -> BGRA conversion is correct');
} catch (e) {
  console.error('❌ Test 2 Failed:', e.message);
  process.exit(1);
}

// Test 3: Spawn vcam-writer and test IPC throughput
try {
  console.log('Running vcam-writer throughput test...');
  const writer = spawn(VCAM_WRITER_PATH, ['640', '480', '60']);
  
  let errorOutput = '';
  writer.stderr.on('data', d => errorOutput += d.toString());
  
  // Write 10 mock frames
  const frameSize = 640 * 480 * 4;
  const dummyFrame = Buffer.alloc(frameSize, 128);
  
  let writePromises = [];
  for (let i = 0; i < 10; i++) {
    writePromises.push(new Promise((resolve) => {
      writer.stdin.write(dummyFrame, () => resolve());
    }));
  }
  
  Promise.all(writePromises).then(() => {
    writer.stdin.end();
  });
  
  writer.on('close', (code) => {
    if (code !== 0) {
      console.error(`❌ Test 3 Failed: vcam-writer exited with code ${code}. Error: ${errorOutput}`);
      process.exit(1);
    } else {
      console.log('✅ Test 3 Passed: vcam-writer successfully processed 10 frames via stdin');
      console.log('--- All tests passed! ---');
    }
  });

} catch (e) {
  console.error('❌ Test 3 Failed:', e.message);
  process.exit(1);
}
