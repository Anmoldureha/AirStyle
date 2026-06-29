const IS_ELECTRON = typeof window !== 'undefined' && window.__ELECTRON__;
const MODEL_PORT = typeof window !== 'undefined' ? window.__MODEL_PORT__ : null;

let customPaths = null;

export function configurePaths(paths) {
  customPaths = paths;
}

export function getPaths() {
  if (customPaths) return customPaths;

  if (IS_ELECTRON && MODEL_PORT) {
    const base = `http://127.0.0.1:${MODEL_PORT}`;
    return {
      wasmBase: `${base}/wasm`,
      gestureRecognizer: `${base}/gesture_recognizer.task`,
      faceDetector: `${base}/blaze_face_short_range.tflite`,
    };
  }

  return {
    wasmBase: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm',
    gestureRecognizer: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
    faceDetector: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
  };
}
