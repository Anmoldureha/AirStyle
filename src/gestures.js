let currentStyleIndex = -1;
let effectActive = false;
let onScreenshot = null;
let totalStyles = 16;

let prevPinchRight = false;
let prevPinchLeft = false;
let prevFrameActive = false;
let cooldown = 0;

export function configure(_, __, total) {
  totalStyles = total;
}

export function onScreenshotRequest(cb) {
  onScreenshot = cb;
}

export function dispatchGesture(gesture, _, pinchRight, pinchLeft, frameActive) {
  if (gesture === 'Thumb_Up') {
    if (onScreenshot) onScreenshot();
    return { type: 'screenshot' };
  }

  if (cooldown > 0 && frameActive) cooldown--;

  if (frameActive) {
    if (!prevFrameActive && currentStyleIndex < 0) {
      currentStyleIndex = 0;
      effectActive = true;
      prevFrameActive = true;
      return { type: 'select', styleIndex: 0 };
    }
    prevFrameActive = true;

    if (cooldown === 0) {
      if (pinchRight && !prevPinchRight && currentStyleIndex >= 0) {
        cooldown = 20;
        currentStyleIndex = (currentStyleIndex + 1) % totalStyles;
        prevPinchRight = true;
        return { type: 'next_style', styleIndex: currentStyleIndex };
      }
      if (pinchLeft && !prevPinchLeft && currentStyleIndex >= 0) {
        cooldown = 20;
        currentStyleIndex = (currentStyleIndex - 1 + totalStyles) % totalStyles;
        prevPinchLeft = true;
        return { type: 'prev_style', styleIndex: currentStyleIndex };
      }
    }

    prevPinchRight = pinchRight;
    prevPinchLeft = pinchLeft;
    return null;
  }

  prevFrameActive = false;
  prevPinchRight = false;
  prevPinchLeft = false;
  cooldown = 0;

  if (currentStyleIndex >= 0) {
    effectActive = false;
    currentStyleIndex = -1;
    return { type: 'deactivate' };
  }

  effectActive = false;
  return null;
}

export function getCurrentStyleIndex() {
  return currentStyleIndex;
}

export function isEffectActive() {
  return effectActive;
}
