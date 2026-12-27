const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('mhsDesktop', {
  isDesktop: true,
  platform: process.platform,
});
