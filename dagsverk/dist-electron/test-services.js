"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const database_service_1 = require("./database.service");
const excel_export_service_1 = require("./excel-export.service");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const ExcelJS = __importStar(require("exceljs"));
async function runTests() {
    console.log('--- Starting Dagsverk Backend Tests ---');
    // 1. Test SQLite Database Service
    const tempDbPath = path.join(__dirname, 'test-dagsverk.db');
    if (fs.existsSync(tempDbPath))
        fs.unlinkSync(tempDbPath);
    const db = new database_service_1.DatabaseService(tempDbPath);
    console.log('✔ SQLite Database initialized successfully');
    // Test Settings
    const settings = db.getSettings();
    if (!settings || settings.expectedHours.hoursPerWorkday !== 8) {
        throw new Error('Default settings failed to load');
    }
    console.log('✔ Default settings verified');
    settings.employeeName = 'Agnes Tester';
    settings.employerName = 'Dagsverk AB';
    db.saveSettings(settings);
    const updatedSettings = db.getSettings();
    if (updatedSettings.employeeName !== 'Agnes Tester') {
        throw new Error('Settings save failed');
    }
    console.log('✔ Settings save/load verified');
    // Test WorkEntries
    db.saveWorkEntry({
        date: '2026-08-17',
        status: 1, // Worked
        startTime: '08:00',
        endTime: '17:00',
        lunchMinutes: 30,
        projectName: 'General',
        notes: 'Unit test work',
        scheduledMinutesOverride: null
    });
    const entries = db.getWorkEntries(2026, 8);
    if (entries.length !== 1 || entries[0].startTime !== '08:00') {
        throw new Error('WorkEntry save/get failed');
    }
    console.log('✔ WorkEntry CRUD verified');
    // Test Projects
    const projects = db.getProjects();
    if (projects.length === 0) {
        throw new Error('Default project missing');
    }
    db.saveProject({ id: 'test-p1', name: 'Design Sprint', isActive: true, isDefault: false });
    const updatedProjects = db.getProjects();
    if (updatedProjects.length < 2) {
        throw new Error('Project save failed');
    }
    console.log('✔ Projects management verified');
    // Test Backup
    const backupFile = await db.createBackup(__dirname);
    if (!fs.existsSync(backupFile)) {
        throw new Error('Backup creation failed');
    }
    console.log('✔ SQLite Backup creation verified:', backupFile);
    fs.unlinkSync(backupFile);
    // 2. Test Excel Export Service
    const testExcelPath = path.join(__dirname, 'test-report.xlsx');
    if (fs.existsSync(testExcelPath))
        fs.unlinkSync(testExcelPath);
    const req = {
        year: 2026,
        month: 8,
        employeeName: 'Agnes Tester',
        employerName: 'Dagsverk AB',
        entries: [
            {
                date: '2026-08-17',
                status: 1,
                startTime: '08:00',
                endTime: '17:00',
                lunchMinutes: 30,
                projectName: 'Design Sprint',
                notes: 'Testing excel export',
                scheduledMinutesOverride: null
            }
        ],
        summary: {
            workedMinutes: 510,
            regularMinutes: 480,
            overtimeMinutes: 30,
            obHours: 0,
            expectedHours: 168,
            openingBalanceMinutes: 60
        },
        language: 1, // English
        overtimeMode: 0, // Comp-Time
        dailyOvertimeThresholdHours: 8
    };
    await excel_export_service_1.ExcelExportService.exportToFile(req, testExcelPath);
    if (!fs.existsSync(testExcelPath)) {
        throw new Error('Excel file was not created');
    }
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(testExcelPath);
    if (workbook.worksheets.length < 2) {
        throw new Error('Expected 2 sheets in Excel workbook');
    }
    const sheet1 = workbook.worksheets[0];
    const sheet2 = workbook.worksheets[1];
    console.log(`✔ Excel Export verified: Sheet 1 "${sheet1.name}", Sheet 2 "${sheet2.name}"`);
    // Clean up
    fs.unlinkSync(tempDbPath);
    fs.unlinkSync(testExcelPath);
    console.log('--- ALL BACKEND TESTS PASSED SUCCESSFULLY ---');
}
runTests().catch(err => {
    console.error('❌ Test failed:', err);
    process.exit(1);
});
