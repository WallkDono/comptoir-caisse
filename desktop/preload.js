// Pont minimal et sûr entre l'interface et le PC : impression et mises à jour.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('comptoirDesktop', {
  print: (job) => ipcRenderer.invoke('comptoir:print', { ip: job.ip, port: job.port, data: job.data }),
  version: () => ipcRenderer.invoke('comptoir:version'),
  onUpdate: (fn) => ipcRenderer.on('comptoir:update', (_e, v) => fn(v)),
  installUpdate: () => ipcRenderer.invoke('comptoir:install-update'),
});
