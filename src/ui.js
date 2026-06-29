let displayCanvas = null;
let ctx = null;
let video = null;
let styleBadge = null;
let fpsBadge = null;
let gestureHint = null;
let statusEl = null;
let progressBar = null;
let loadingScreen = null;
let errorScreen = null;
let errorMessage = null;
let errorRetry = null;
let flashEl = null;
let vcamToggle = null;

let styleDefs = [];
let styleThumbs = [];

export function init() {
  displayCanvas = document.getElementById('display');
  ctx = displayCanvas.getContext('2d');
  video = document.getElementById('webcam');
  styleBadge = document.getElementById('style-badge');
  fpsBadge = document.getElementById('fps-badge');
  gestureHint = document.getElementById('gesture-hint');
  statusEl = document.getElementById('loading-status');
  progressBar = document.getElementById('loading-bar');
  loadingScreen = document.getElementById('loading-screen');
  errorScreen = document.getElementById('error-screen');
  errorMessage = document.getElementById('error-message');
  errorRetry = document.getElementById('error-retry');
  flashEl = document.getElementById('screenshot-flash');
  vcamToggle = document.getElementById('vcam-toggle');
}

export function setStyleDefs(defs) {
  styleDefs = defs;
}

export function setStyleThumbs(thumbs) {
  styleThumbs = thumbs;
}

export function updateLoadingStatus(text, progress) {
  if (statusEl) statusEl.textContent = text;
  if (progressBar) progressBar.style.width = `${Math.round(progress * 100)}%`;
}

export function hideLoading() {
  if (loadingScreen) loadingScreen.classList.add('hidden');
}

export function showError(message, onRetry) {
  if (errorMessage) errorMessage.textContent = message;
  if (errorScreen) errorScreen.classList.remove('hidden');
  if (errorRetry) {
    errorRetry.onclick = () => {
      errorScreen.classList.add('hidden');
      if (onRetry) onRetry();
    };
  }
}

export function flashScreenshot() {
  if (flashEl) {
    flashEl.classList.remove('hidden');
    flashEl.classList.add('show');
    setTimeout(() => {
      flashEl.classList.remove('show');
      flashEl.classList.add('hidden');
    }, 150);
  }
}

export function setupVcamToggle(onToggle) {
  if (!vcamToggle) return;
  
  vcamToggle.classList.remove('hidden');
  vcamToggle.onclick = async () => {
    const isActive = await onToggle();
    if (isActive) {
      vcamToggle.textContent = '🎥 Virtual Camera: ON';
      vcamToggle.classList.add('active');
    } else {
      vcamToggle.textContent = '🎥 Virtual Camera: OFF';
      vcamToggle.classList.remove('active');
    }
  };
}

export function renderDisplay({ styleIndex, active, frameActive, fps }) {

  if (styleBadge) {
    if (active && styleIndex >= 0 && styleIndex < styleDefs.length) {
      styleBadge.textContent = styleDefs[styleIndex].name;
      styleBadge.classList.add('active');
    } else {
      styleBadge.textContent = 'Normal';
      styleBadge.classList.remove('active');
    }
  }

  if (fpsBadge) {
    fpsBadge.textContent = `${fps} FPS`;
  }

  if (gestureHint) {
    if (frameActive) {
      gestureHint.textContent = '🤏 Left pinch=prev style ｜ Right pinch=next style';
    } else {
      gestureHint.textContent = '✋ Show both hands to frame the filter region';
    }
  }
}

export function getDisplayCanvas() {
  return displayCanvas;
}

export function resizeDisplay() {
  if (!displayCanvas || !video) return;
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;

  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const scale = Math.min(winW / vw, winH / vh);
  const cw = Math.floor(vw * scale);
  const ch = Math.floor(vh * scale);

  displayCanvas.width = vw;
  displayCanvas.height = vh;
  displayCanvas.style.width = cw + 'px';
  displayCanvas.style.height = ch + 'px';
}
