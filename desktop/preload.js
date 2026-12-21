const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('sp', { pair: (code) => ipcRenderer.invoke('pair', code) })
