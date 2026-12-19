const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('nightSkyPetDesktop', {
  setIgnore(ignore) {
    ipcRenderer.send('nsp:set-ignore', Boolean(ignore))
  },
  dragStart() {
    ipcRenderer.send('nsp:drag-start')
  },
  dragEnd() {
    ipcRenderer.send('nsp:drag-end')
  },
  showMenu(items) {
    return ipcRenderer.invoke('nsp:show-menu', items)
  },
  close() {
    ipcRenderer.send('nsp:close')
  },
  runtimeState() {
    return ipcRenderer.invoke('nsp:runtime-state')
  },
  cursorInWindow() {
    return ipcRenderer.invoke('nsp:local-cursor')
  },
  onDragMoved(callback) {
    const listener = () => callback()
    ipcRenderer.on('nsp:drag-moved', listener)
    return () => ipcRenderer.removeListener('nsp:drag-moved', listener)
  },
})
