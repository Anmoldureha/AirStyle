const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

let video = null;
let stream = null;

export async function startCamera() {
  video = document.getElementById('webcam');
  if (!video) throw new Error('Video element not found');

  stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: VIDEO_WIDTH },
      height: { ideal: VIDEO_HEIGHT },
      facingMode: 'user',
    },
    audio: false,
  });

  video.srcObject = stream;
  await video.play();
  return video;
}

export function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  if (video) {
    video.srcObject = null;
  }
}

export function getVideo() {
  return video;
}

export function getVideoDimensions() {
  if (!video) return { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  return {
    width: video.videoWidth || VIDEO_WIDTH,
    height: video.videoHeight || VIDEO_HEIGHT,
  };
}
