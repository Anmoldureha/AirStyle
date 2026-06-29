const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

const MIME_TYPES = {
  '.pb': 'application/octet-stream',
  '.json': 'application/json',
  '.task': 'application/octet-stream',
  '.tflite': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.js': 'application/javascript',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

function getModelsDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'models');
  }
  return path.join(__dirname, '..', 'models');
}

function startModelServer() {
  return new Promise((resolve) => {
    const modelsDir = getModelsDir();
    const server = http.createServer((req, res) => {
      const filePath = path.join(modelsDir, decodeURIComponent(req.url));
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      const stat = fs.statSync(filePath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Access-Control-Allow-Origin': '*',
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      process.env.MODEL_PORT = String(server.address().port);
      resolve();
    });
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'webcam-masti',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
    autoHideMenuBar: true,
    backgroundColor: '#000',
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  
  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[Frontend] ${message}`);
  });
}

let vcamWriterProcess = null;

function getWriterPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'native', 'vcam-writer', 'vcam-writer');
  }
  return path.join(__dirname, '..', 'native', 'vcam-writer', 'vcam-writer');
}

function stopVcamWriter() {
  if (vcamWriterProcess) {
    vcamWriterProcess.kill();
    vcamWriterProcess = null;
  }
}

ipcMain.handle('vcam:start', (event, width, height) => {
  stopVcamWriter();
  const writerPath = getWriterPath();
  
  if (!fs.existsSync(writerPath)) {
    console.error(`vcam-writer not found at ${writerPath}`);
    return false;
  }
  
  vcamWriterProcess = spawn(writerPath, [String(width), String(height)]);
  
  vcamWriterProcess.stdin.on('error', (err) => {
    if (err.code !== 'EPIPE') {
      console.error('vcam writer stdin error:', err);
    }
  });
  
  vcamWriterProcess.stderr.on('data', data => {
    console.error(`[vcam-writer] ${data}`);
  });
  
  vcamWriterProcess.on('exit', () => {
    vcamWriterProcess = null;
  });
  
  return true;
});

ipcMain.handle('vcam:stop', () => {
  stopVcamWriter();
  return true;
});

ipcMain.on('vcam:frame', (event, buffer) => {
  if (vcamWriterProcess && vcamWriterProcess.stdin && !vcamWriterProcess.stdin.destroyed) {
    const buf = Buffer.from(buffer);
    vcamWriterProcess.stdin.write(buf);
  }
});

ipcMain.handle('vcam:isAvailable', () => {
  return fs.existsSync(getWriterPath());
});

app.whenReady().then(async () => {
  await startModelServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  stopVcamWriter();
  if (process.platform !== 'darwin') app.quit();
});
