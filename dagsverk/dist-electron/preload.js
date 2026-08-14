"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const electronAPI = {
    getSettings: () => electron_1.ipcRenderer.invoke('db:get-settings'),
    saveSettings: (settings) => electron_1.ipcRenderer.invoke('db:save-settings', settings),
    getWorkEntries: (year, month) => electron_1.ipcRenderer.invoke('db:get-entries', year, month),
    saveWorkEntry: (entry) => electron_1.ipcRenderer.invoke('db:save-entry', entry),
    deleteWorkEntry: (date) => electron_1.ipcRenderer.invoke('db:delete-entry', date),
    getMonthRecord: (year, month) => electron_1.ipcRenderer.invoke('db:get-month', year, month),
    saveMonthRecord: (record) => electron_1.ipcRenderer.invoke('db:save-month', record),
    getProjects: () => electron_1.ipcRenderer.invoke('db:get-projects'),
    saveProject: (project) => electron_1.ipcRenderer.invoke('db:save-project', project),
    deleteProject: (id) => electron_1.ipcRenderer.invoke('db:delete-project', id),
    createBackup: (folder) => electron_1.ipcRenderer.invoke('db:backup', folder),
    restoreBackup: (filePath) => electron_1.ipcRenderer.invoke('db:restore', filePath),
    exportExcel: (request, outputPath) => electron_1.ipcRenderer.invoke('export:excel', request, outputPath),
    showSaveDialog: (options) => electron_1.ipcRenderer.invoke('dialog:save-file', options),
    showOpenDialog: (options) => electron_1.ipcRenderer.invoke('dialog:open-file', options),
    minimizeWindow: () => electron_1.ipcRenderer.send('window:minimize'),
    maximizeWindow: () => electron_1.ipcRenderer.send('window:maximize'),
    closeWindow: () => electron_1.ipcRenderer.send('window:close'),
    isMaximized: () => electron_1.ipcRenderer.invoke('window:is-maximized')
};
electron_1.contextBridge.exposeInMainWorld('electronAPI', electronAPI);
