import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';
import { getPaths } from './model-paths.js';

let faceDetector = null;

export async function init(onProgress) {
  if (onProgress) onProgress('Loading face detector...');
  const paths = getPaths();

  const vision = await FilesetResolver.forVisionTasks(paths.wasmBase);
  faceDetector = await FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: paths.faceDetector,
        delegate: 'CPU',
    },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.5,
  });
  if (onProgress) onProgress('Face detector ready');
}

export function detect(video, timestamp) {
  if (!faceDetector) return null;

  const result = faceDetector.detectForVideo(video, timestamp);

  if (!result.detections || result.detections.length === 0) {
    return null;
  }

  const detection = result.detections[0];
  const bb = detection.boundingBox;
  if (!bb) return null;

  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;

  const margin = 0.2;
  const cx = bb.originX + bb.width / 2;
  const cy = bb.originY + bb.height / 2;
  const size = Math.max(bb.width, bb.height) * (1 + margin * 2);

  let x = Math.round(cx - size / 2);
  let y = Math.round(cy - size / 2);
  let w = Math.round(size);
  let h = Math.round(size);

  x = Math.max(0, Math.min(x, vw - w));
  y = Math.max(0, Math.min(y, vh - h));
  w = Math.min(w, vw - x);
  h = Math.min(h, vh - y);

  return { x, y, w, h };
}

export function extractFaceData(video, faceRect, targetSize) {
  const sx = Math.max(0, faceRect.x);
  const sy = Math.max(0, faceRect.y);
  const sw = Math.min(faceRect.w, (video.videoWidth || 640) - sx);
  const sh = Math.min(faceRect.h, (video.videoHeight || 480) - sy);

  if (sw < 10 || sh < 10) return null;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = targetSize;
  tempCanvas.height = targetSize;
  const ctx = tempCanvas.getContext('2d');

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetSize, targetSize);
  return ctx.getImageData(0, 0, targetSize, targetSize);
}
