let isRunning = false;
let captureInterval = null;
let captureCanvas = null;
let captureCtx = null;
let sourceCanvas = null;

export async function init(canvas) {
  sourceCanvas = canvas;
  captureCanvas = document.createElement('canvas');
  captureCtx = captureCanvas.getContext('2d');
  
  if (window.vcam) {
    return await window.vcam.isAvailable();
  }
  return false;
}

export async function toggle() {
  if (!window.vcam) return false;
  
  if (isRunning) {
    await stop();
    return false;
  } else {
    await start();
    return true;
  }
}

async function start() {
  if (isRunning || !sourceCanvas) return;
  
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  captureCanvas.width = width;
  captureCanvas.height = height;
  
  const started = await window.vcam.start(width, height);
  if (!started) {
    console.error('Failed to start vcam writer process');
    return;
  }
  
  isRunning = true;
  
  // Capture at ~30 FPS
  captureInterval = setInterval(() => {
    if (!isRunning) return;
    
    captureCtx.drawImage(sourceCanvas, 0, 0);
    const imageData = captureCtx.getImageData(0, 0, width, height);
    
    // Convert RGBA to BGRA in-place
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      data[i] = data[i + 2]; // B
      data[i + 2] = r;       // R
    }
    
    window.vcam.sendFrame(data.buffer);
  }, 1000 / 30);
}

async function stop() {
  if (!isRunning) return;
  
  isRunning = false;
  if (captureInterval) {
    clearInterval(captureInterval);
    captureInterval = null;
  }
  
  await window.vcam.stop();
}

export function isActive() {
  return isRunning;
}
