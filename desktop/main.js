// Comptoir caisse : application PC (Electron).
// Charge l'interface de ../app, imprime les bons en direct sur les imprimantes IP
// (ESC/POS, port 9100) et se met à jour depuis les Releases GitHub.
const { app, BrowserWindow, ipcMain, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');

let win;
const appDir = fs.existsSync(path.join(__dirname, 'app')) ? path.join(__dirname, 'app') : path.join(__dirname, '..', 'app');

function createWindow() {
  win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#1e2b2f',
    title: 'Comptoir caisse',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.loadFile(path.join(appDir, 'index.html'));
  // Les liens externes s'ouvrent dans le navigateur, pas dans la caisse.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); }
  });
}

// Impression réseau : envoie les octets ESC/POS tels quels sur IP:port.
const HOST_RE = /^[A-Za-z0-9][A-Za-z0-9.\-]{0,252}$/;
ipcMain.handle('comptoir:print', async (_e, job) => {
  const ip = String(job && job.ip || '').trim();
  const port = parseInt(job && job.port, 10) || 9100;
  if (!HOST_RE.test(ip) || port < 1 || port > 65535) throw new Error('adresse IP ou port invalide');
  const bytes = Buffer.from(String(job.data || ''), 'base64');
  if (!bytes.length || bytes.length > 512 * 1024) throw new Error('bon vide ou trop grand');
  await new Promise((resolve, reject) => {
    const sock = net.createConnection({ host: ip, port });
    let done = false;
    const finish = (err) => { if (done) return; done = true; sock.destroy(); err ? reject(err) : resolve(); };
    sock.setTimeout(5000, () => finish(new Error('imprimante injoignable (' + ip + ':' + port + ')')));
    sock.on('connect', () => sock.end(bytes));
    sock.on('error', (err) => finish(new Error(err.code === 'ECONNREFUSED' ? 'connexion refusée par ' + ip : err.message)));
    sock.on('close', () => finish());
  });
  return true;
});
ipcMain.handle('comptoir:version', () => app.getVersion());

function setupUpdates() {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.on('update-downloaded', () => {
      if (win) win.webContents.send('comptoir:update', 'ready');
    });
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
    setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 60 * 60 * 1000);
    ipcMain.handle('comptoir:install-update', () => autoUpdater.quitAndInstall());
  } catch (e) { /* pas de mise à jour automatique */ }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]) : null);
  createWindow();
  setupUpdates();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
