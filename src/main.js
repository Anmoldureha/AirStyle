import { startCamera, getVideo, getVideoDimensions } from './camera.js';
import { init as initHandTracker, detect as detectHand } from './hand-tracker.js';
import { init as initStylizer, stylizeRegion } from './stylizer.js';
import { STYLE_DEFS, generateThumbs, getNumStyles } from './style-defs.js';
import { configure as configureGestures, dispatchGesture, getCurrentStyleIndex, isEffectActive, onScreenshotRequest } from './gestures.js';
import { init as initUI, setStyleDefs, setStyleThumbs, updateLoadingStatus, hideLoading, showError, flashScreenshot, renderDisplay, resizeDisplay, getDisplayCanvas, setupVcamToggle } from './ui.js';
import { takeScreenshot } from './screenshot.js';
import * as vcam from './vcam.js';

let animFrameId = null;
let frameCount = 0;
let fpsFrames = 0;
let fpsTime = 0;
let currentFps = 0;

let prevSelection = -1;

async function init() {
  try {
    initUI();
    initStylizer();

    const totalSteps = 2;
    let step = 0;
    const progress = (msg) => {
      step++;
      updateLoadingStatus(msg, step / totalSteps);
    };

    progress('Starting camera...');
    await startCamera();

    await initHandTracker(progress);

    progress('Preparing styles...');
    setStyleThumbs(generateThumbs());
    setStyleDefs(STYLE_DEFS);
    configureGestures(0, 0, getNumStyles());

    onScreenshotRequest(() => {
      takeScreenshot(getDisplayCanvas());
      flashScreenshot();
    });

    window.addEventListener('resize', resizeDisplay);
    resizeDisplay();

    console.log('window.vcam exists?', !!window.vcam);
    const vcamAvailable = await vcam.init(getDisplayCanvas());
    console.log('vcamAvailable?', vcamAvailable);
    if (vcamAvailable) {
      setupVcamToggle(vcam.toggle);
    }

    updateLoadingStatus('Show 4 fingers to start', 1);
    setTimeout(() => {
      hideLoading();
      startLoop();
    }, 400);

  } catch (err) {
    console.error('Init failed:', err);
    showError(err.message || 'Failed to initialize', () => location.reload());
  }
}

function startLoop() {
  fpsTime = performance.now();
  fpsFrames = 0;
  currentFps = 0;
  frameCount = 0;
  loop(performance.now());
}

function loop(timestamp) {
  animFrameId = requestAnimationFrame(loop);
  frameCount++;

  fpsFrames++;
  if (timestamp - fpsTime >= 1000) {
    currentFps = fpsFrames;
    fpsFrames = 0;
    fpsTime = timestamp;
  }

  const video = getVideo();
  if (!video || !video.videoWidth) return;

  const dims = getVideoDimensions();
  const display = getDisplayCanvas();
  const ctx = display.getContext('2d');
  const vw = display.width;
  const vh = display.height;

  const handResult = detectHand(video, timestamp);
  const frameActive = handResult ? handResult.hasBothHands : false;

  if (handResult) {
    dispatchGesture(
      null,
      0,
      handResult.pinchRight,
      handResult.pinchLeft,
      frameActive
    );
  }

  const active = isEffectActive();
  const styleIndex = getCurrentStyleIndex();

  const selectionChanged = styleIndex !== prevSelection;
  if (selectionChanged) prevSelection = styleIndex;

  const frameBox = handResult ? handResult.frameBox : null;
  const hasFilterRegion = active && styleIndex >= 0 && frameBox;



  ctx.clearRect(0, 0, vw, vh);

  // draw mirrored video
  ctx.save();
  ctx.scale(-1, 1);
  ctx.translate(-vw, 0);
  ctx.drawImage(video, 0, 0, vw, vh);
  ctx.restore();

  // filter region inside two-hand frame
  if (frameBox) {
    const fx = Math.round((1 - frameBox.x - frameBox.w) * vw);
    const fy = Math.round(frameBox.y * vh);
    const fw = Math.round(frameBox.w * vw);
    const fh = Math.round(frameBox.h * vh);

    if (fw >= 8 && fh >= 8 && fx >= 0 && fy >= 0 && fx + fw <= vw && fy + fh <= vh) {
      if (hasFilterRegion) {
        const regionData = ctx.getImageData(fx, fy, fw, fh);
        const filtered = stylizeRegion(regionData, styleIndex);
        ctx.putImageData(filtered, fx, fy);
      }

      ctx.strokeStyle = hasFilterRegion ? '#00ff88' : '#ffffff66';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx, fy, fw, fh);
    }
  }

  renderDisplay({
    styleIndex,
    active,
    frameActive,
    fps: currentFps,
    forceHudUpdate: selectionChanged,
  });
}

function cleanup() {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

init().catch(err => {
  console.error('Fatal error:', err);
  showError(err.message || 'Unexpected error', () => location.reload());
});

window.addEventListener('beforeunload', cleanup);
