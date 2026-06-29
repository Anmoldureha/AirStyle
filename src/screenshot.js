export function takeScreenshot(canvas) {
  const link = document.createElement('a');
  link.download = `webcam-masti-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
