import { GestureRecognizer, FilesetResolver } from '@mediapipe/tasks-vision';
import { getPaths } from './model-paths.js';

const IDX = {
  THUMB_TIP: 4,
  INDEX_TIP: 8,
};

let gestureRecognizer = null;

export async function init(onProgress) {
  if (onProgress) onProgress('Loading hand tracker...');
  const paths = getPaths();

  const vision = await FilesetResolver.forVisionTasks(paths.wasmBase);
  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: paths.gestureRecognizer,
      delegate: 'CPU',
    },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.3,
    minHandPresenceConfidence: 0.3,
    minTrackingConfidence: 0.3,
  });
  if (onProgress) onProgress('Hand tracker ready');
}

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function detect(video, timestamp) {
  if (!gestureRecognizer) return null;

  const result = gestureRecognizer.recognizeForVideo(video, timestamp);

  if (!result || !result.landmarks || result.landmarks.length === 0) {
    return null;
  }

  // collect all available landmark sets (up to 2)
  const points = [];
  let pinchLeft = false;
  let pinchRight = false;

  for (let i = 0; i < result.landmarks.length && i < 2; i++) {
    const lm = result.landmarks[i];
    const thumb = lm[IDX.THUMB_TIP];
    const index = lm[IDX.INDEX_TIP];
    if (thumb && index) {
      points.push({ thumb, index });

      // whether this hand is pinching
      const pinching = dist(thumb, index) < 0.06;

      // use wrist x to determine left vs right hand
      const wrist = lm[0];
      if (wrist && wrist.x < 0.5) {
        pinchLeft = pinching;
      } else {
        pinchRight = pinching;
      }
    }
  }

  let frameBox = null;

  // build frame from all available finger points
  if (points.length === 2) {
    // 2 hands: use all 4 points
    const pts = [
      points[0].thumb, points[0].index,
      points[1].thumb, points[1].index,
    ];
    const lx = Math.min(...pts.map(p => p.x));
    const ly = Math.min(...pts.map(p => p.y));
    const rx = Math.max(...pts.map(p => p.x));
    const ry = Math.max(...pts.map(p => p.y));
    frameBox = { x: lx, y: ly, w: rx - lx, h: ry - ly };
  } else if (points.length === 1) {
    // 1 hand: use just thumb + index as a small square
    const thumb = points[0].thumb;
    const index = points[0].index;
    const lx = Math.min(thumb.x, index.x);
    const ly = Math.min(thumb.y, index.y);
    const rx = Math.max(thumb.x, index.x);
    const ry = Math.max(thumb.y, index.y);
    frameBox = { x: lx, y: ly, w: rx - lx, h: ry - ly };
  }

  return {
    pinchLeft,
    pinchRight,
    frameBox,
    hasBothHands: points.length === 2,
  };
}
