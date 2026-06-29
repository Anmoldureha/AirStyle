const { contextBridge, ipcRenderer } = require('electron');
console.log('PRELOAD IS RUNNING');

contextBridge.exposeInMainWorld('__ELECTRON__', true);
contextBridge.exposeInMainWorld('__MODEL_PORT__', parseInt(process.env.MODEL_PORT, 10));

contextBridge.exposeInMainWorld('vcam', {
  start: (width, height) => ipcRenderer.invoke('vcam:start', width, height),
  stop: () => ipcRenderer.invoke('vcam:stop'),
  sendFrame: (buffer) => ipcRenderer.send('vcam:frame', buffer),
  isAvailable: () => ipcRenderer.invoke('vcam:isAvailable'),
});
