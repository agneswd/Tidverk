"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const electronAPI = {
    getWorkspaces: () => electron_1.ipcRenderer.invoke('db:get-workspaces'),
    saveWorkspace: (workspace) => electron_1.ipcRenderer.invoke('db:save-workspace', workspace),
    deleteWorkspace: (id) => electron_1.ipcRenderer.invoke('db:delete-workspace', id),
    getAppPreferences: () => electron_1.ipcRenderer.invoke('db:get-preferences'),
    saveAppPreferences: (prefs) => electron_1.ipcRenderer.invoke('db:save-preferences', prefs),
    getSettings: (workspaceId) => electron_1.ipcRenderer.invoke('db:get-settings', workspaceId),
    saveSettings: (settings, workspaceId) => electron_1.ipcRenderer.invoke('db:save-settings', settings, workspaceId),
    getWorkEntries: (year, month, workspaceId) => electron_1.ipcRenderer.invoke('db:get-entries', year, month, workspaceId),
    saveWorkEntry: (entry, workspaceId) => electron_1.ipcRenderer.invoke('db:save-entry', entry, workspaceId),
    deleteWorkEntry: (date, workspaceId) => electron_1.ipcRenderer.invoke('db:delete-entry', date, workspaceId),
    getMonthRecord: (year, month, defaultOpening, workspaceId) => electron_1.ipcRenderer.invoke('db:get-month', year, month, defaultOpening, workspaceId),
    saveMonthRecord: (record, workspaceId) => electron_1.ipcRenderer.invoke('db:save-month', record, workspaceId),
    getProjects: (workspaceId) => electron_1.ipcRenderer.invoke('db:get-projects', workspaceId),
    saveProject: (project, workspaceId) => electron_1.ipcRenderer.invoke('db:save-project', project, workspaceId),
    deleteProject: (id, workspaceId) => electron_1.ipcRenderer.invoke('db:delete-project', id, workspaceId),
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
