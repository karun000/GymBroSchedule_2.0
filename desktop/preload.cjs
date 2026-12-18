const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gymbro', {
  alert: (title, message, buttons) => ipcRenderer.invoke('gymbro:alert', title, message, buttons),
  copy: text => ipcRenderer.invoke('gymbro:copy', text),
  notify: (title, body) => ipcRenderer.invoke('gymbro:notify', title, body),
  initialLink: () => ipcRenderer.invoke('gymbro:initial-link'),
  openURL: url => ipcRenderer.invoke('gymbro:open-url', url),
  onLink: listener => {
    const callback = (_event, url) => listener(url);
    ipcRenderer.on('gymbro:link', callback);
    return () => ipcRenderer.removeListener('gymbro:link', callback);
  },
});
