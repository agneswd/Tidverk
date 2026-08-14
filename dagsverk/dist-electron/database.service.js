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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseService = void 0;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const electron_1 = require("electron");
class DatabaseService {
    db;
    dbPath;
    constructor(customPath) {
        if (customPath) {
            this.dbPath = customPath;
        }
        else {
            const userData = electron_1.app ? electron_1.app.getPath('userData') : path.join(process.cwd(), 'data');
            if (!fs.existsSync(userData)) {
                fs.mkdirSync(userData, { recursive: true });
            }
            this.dbPath = path.join(userData, 'dagsverk.db');
        }
        this.db = new better_sqlite3_1.default(this.dbPath);
        this.db.pragma('journal_mode = WAL');
        this.initSchema();
    }
    getDatabasePath() {
        return this.dbPath;
    }
    initSchema() {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS WorkEntries (
        Date TEXT PRIMARY KEY,
        Status INTEGER NOT NULL,
        StartTime TEXT,
        EndTime TEXT,
        LunchMinutes INTEGER NOT NULL DEFAULT 0,
        ProjectName TEXT,
        Notes TEXT,
        ScheduledMinutesOverride INTEGER,
        CreatedAt TEXT NOT NULL,
        UpdatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS Settings (
        Id INTEGER PRIMARY KEY,
        EmployeeName TEXT NOT NULL DEFAULT '',
        EmployerName TEXT NOT NULL DEFAULT '',
        DefaultProject TEXT NOT NULL DEFAULT 'General',
        HourlyRate DECIMAL NOT NULL DEFAULT 0,
        SalaryType INTEGER NOT NULL DEFAULT 0,
        MonthlySalary DECIMAL NOT NULL DEFAULT 0,
        EmploymentPercent DECIMAL NOT NULL DEFAULT 100,
        ExpectedHoursPerWorkday DECIMAL NOT NULL DEFAULT 8,
        ExpectedWorkingWeekdays TEXT NOT NULL DEFAULT '1,2,3,4,5',
        ExcludePublicHolidays INTEGER NOT NULL DEFAULT 1,
        DefaultStartTime TEXT NOT NULL DEFAULT '08:00',
        DefaultEndTime TEXT NOT NULL DEFAULT '16:30',
        DefaultLunchMinutes INTEGER NOT NULL DEFAULT 30,
        ThemePreference INTEGER NOT NULL DEFAULT 0,
        MonthViewPreference INTEGER NOT NULL DEFAULT 0,
        TaxMode INTEGER NOT NULL DEFAULT 0,
        TaxYear INTEGER NOT NULL DEFAULT 2026,
        TaxTableNumber INTEGER NOT NULL DEFAULT 30,
        TaxColumn INTEGER NOT NULL DEFAULT 1,
        ManualTaxValue DECIMAL,
        OpeningBalanceMinutes INTEGER NOT NULL DEFAULT 0,
        LanguagePreference INTEGER NOT NULL DEFAULT 0,
        CurrencyPreference INTEGER NOT NULL DEFAULT 0,
        InterfaceScalePercent INTEGER NOT NULL DEFAULT 100,
        ExportLanguagePreference INTEGER NOT NULL DEFAULT 2,
        OvertimeCompensationMode INTEGER NOT NULL DEFAULT 0,
        OvertimePremiumPercent DECIMAL NOT NULL DEFAULT 50,
        OvertimeDailyThresholdHours DECIMAL NOT NULL DEFAULT 8,
        OvertimeThresholdMode INTEGER NOT NULL DEFAULT 0,
        OvertimeDefaultRateType INTEGER NOT NULL DEFAULT 0,
        OvertimeRateBandsJson TEXT NOT NULL DEFAULT '[]'
      );

      CREATE TABLE IF NOT EXISTS MonthRecords (
        Year INTEGER NOT NULL,
        Month INTEGER NOT NULL,
        OpeningBalanceMinutes INTEGER NOT NULL DEFAULT 0,
        ExpectedMinutesOverride INTEGER,
        OpeningBalanceWasEdited INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (Year, Month)
      );

      CREATE TABLE IF NOT EXISTS Projects (
        Id TEXT PRIMARY KEY,
        Name TEXT NOT NULL,
        IsActive INTEGER NOT NULL DEFAULT 1,
        IsDefault INTEGER NOT NULL DEFAULT 0
      );
    `);
        // Ensure default settings row exists
        const settings = this.db.prepare('SELECT Id FROM Settings WHERE Id = 1').get();
        if (!settings) {
            this.db.prepare(`
        INSERT INTO Settings (
          Id, EmployeeName, EmployerName, DefaultProject, HourlyRate, SalaryType,
          MonthlySalary, EmploymentPercent, ExpectedHoursPerWorkday, ExpectedWorkingWeekdays,
          ExcludePublicHolidays, DefaultStartTime, DefaultEndTime, DefaultLunchMinutes,
          ThemePreference, MonthViewPreference, TaxMode, TaxYear, TaxTableNumber,
          TaxColumn, ManualTaxValue, OpeningBalanceMinutes, LanguagePreference,
          CurrencyPreference, InterfaceScalePercent, ExportLanguagePreference,
          OvertimeCompensationMode, OvertimePremiumPercent, OvertimeDailyThresholdHours,
          OvertimeThresholdMode, OvertimeDefaultRateType, OvertimeRateBandsJson
        ) VALUES (
          1, '', '', 'General', 0, 0,
          0, 100, 8, '1,2,3,4,5',
          1, '08:00', '16:30', 30,
          0, 0, 0, 2026, 30,
          1, NULL, 0, 0,
          0, 100, 2,
          0, 50, 8,
          0, 0, '[]'
        )
      `).run();
        }
        // Ensure at least one default project exists
        const projectCount = this.db.prepare('SELECT COUNT(*) as cnt FROM Projects').get().cnt;
        if (projectCount === 0) {
            this.db.prepare(`
        INSERT INTO Projects (Id, Name, IsActive, IsDefault)
        VALUES ('default-proj-1', 'General', 1, 1)
      `).run();
        }
    }
    // --- Settings ---
    getSettings() {
        const row = this.db.prepare('SELECT * FROM Settings WHERE Id = 1').get();
        if (!row)
            return null;
        return {
            employeeName: row.EmployeeName,
            employerName: row.EmployerName,
            defaultProject: row.DefaultProject,
            salary: {
                type: row.SalaryType,
                hourlyRate: Number(row.HourlyRate),
                monthlySalary: Number(row.MonthlySalary),
                employmentPercent: Number(row.EmploymentPercent)
            },
            expectedHours: {
                hoursPerWorkday: Number(row.ExpectedHoursPerWorkday),
                workingWeekdays: row.ExpectedWorkingWeekdays.split(',').map(Number),
                excludePublicHolidays: Boolean(row.ExcludePublicHolidays)
            },
            defaultStartTime: row.DefaultStartTime,
            defaultEndTime: row.DefaultEndTime,
            defaultLunchMinutes: row.DefaultLunchMinutes,
            taxSettings: {
                mode: row.TaxMode,
                taxYear: row.TaxYear,
                tableNumber: row.TaxTableNumber,
                column: row.TaxColumn,
                manualMonthlyDeduction: row.ManualTaxValue !== null ? Number(row.ManualTaxValue) : null
            },
            themePreference: row.ThemePreference,
            openingBalanceMinutes: row.OpeningBalanceMinutes,
            monthViewPreference: row.MonthViewPreference,
            languagePreference: row.LanguagePreference,
            currencyPreference: ['SEK', 'EUR', 'USD', 'GBP', 'NOK', 'DKK'][row.CurrencyPreference] || 'SEK',
            interfaceScalePercent: row.InterfaceScalePercent,
            exportLanguagePreference: row.ExportLanguagePreference,
            overtimeCompensation: {
                mode: row.OvertimeCompensationMode,
                defaultRateType: row.OvertimeDefaultRateType,
                defaultRateValue: Number(row.OvertimePremiumPercent),
                dailyThresholdHours: Number(row.OvertimeDailyThresholdHours),
                thresholdMode: row.OvertimeThresholdMode,
                rateBands: JSON.parse(row.OvertimeRateBandsJson || '[]')
            }
        };
    }
    saveSettings(settings) {
        const currencyIdx = ['SEK', 'EUR', 'USD', 'GBP', 'NOK', 'DKK'].indexOf(settings.currencyPreference);
        const curr = currencyIdx >= 0 ? currencyIdx : 0;
        this.db.prepare(`
      UPDATE Settings SET
        EmployeeName = ?,
        EmployerName = ?,
        DefaultProject = ?,
        HourlyRate = ?,
        SalaryType = ?,
        MonthlySalary = ?,
        EmploymentPercent = ?,
        ExpectedHoursPerWorkday = ?,
        ExpectedWorkingWeekdays = ?,
        ExcludePublicHolidays = ?,
        DefaultStartTime = ?,
        DefaultEndTime = ?,
        DefaultLunchMinutes = ?,
        ThemePreference = ?,
        MonthViewPreference = ?,
        TaxMode = ?,
        TaxYear = ?,
        TaxTableNumber = ?,
        TaxColumn = ?,
        ManualTaxValue = ?,
        OpeningBalanceMinutes = ?,
        LanguagePreference = ?,
        CurrencyPreference = ?,
        InterfaceScalePercent = ?,
        ExportLanguagePreference = ?,
        OvertimeCompensationMode = ?,
        OvertimePremiumPercent = ?,
        OvertimeDailyThresholdHours = ?,
        OvertimeThresholdMode = ?,
        OvertimeDefaultRateType = ?,
        OvertimeRateBandsJson = ?
      WHERE Id = 1
    `).run(settings.employeeName || '', settings.employerName || '', settings.defaultProject || '', settings.salary.hourlyRate || 0, settings.salary.type || 0, settings.salary.monthlySalary || 0, settings.salary.employmentPercent || 100, settings.expectedHours.hoursPerWorkday || 8, settings.expectedHours.workingWeekdays.join(','), settings.expectedHours.excludePublicHolidays ? 1 : 0, settings.defaultStartTime || '08:00', settings.defaultEndTime || '16:30', settings.defaultLunchMinutes ?? 30, settings.themePreference || 0, settings.monthViewPreference || 0, settings.taxSettings.mode || 0, settings.taxSettings.taxYear || 2026, settings.taxSettings.tableNumber || 30, settings.taxSettings.column || 1, settings.taxSettings.manualMonthlyDeduction, settings.openingBalanceMinutes || 0, settings.languagePreference || 0, curr, settings.interfaceScalePercent || 100, settings.exportLanguagePreference ?? 2, settings.overtimeCompensation.mode || 0, settings.overtimeCompensation.defaultRateValue || 50, settings.overtimeCompensation.dailyThresholdHours || 8, settings.overtimeCompensation.thresholdMode || 0, settings.overtimeCompensation.defaultRateType || 0, JSON.stringify(settings.overtimeCompensation.rateBands || []));
    }
    // --- WorkEntries ---
    getWorkEntries(year, month) {
        const monthPrefix = `${year}-${String(month).padStart(2, '0')}%`;
        const rows = this.db.prepare('SELECT * FROM WorkEntries WHERE Date LIKE ? ORDER BY Date ASC').all(monthPrefix);
        return rows.map(r => ({
            date: r.Date,
            status: r.Status,
            startTime: r.StartTime,
            endTime: r.EndTime,
            lunchMinutes: r.LunchMinutes,
            projectName: r.ProjectName,
            notes: r.Notes,
            scheduledMinutesOverride: r.ScheduledMinutesOverride,
            createdAt: r.CreatedAt,
            updatedAt: r.UpdatedAt
        }));
    }
    saveWorkEntry(entry) {
        const now = new Date().toISOString();
        const existing = this.db.prepare('SELECT Date FROM WorkEntries WHERE Date = ?').get(entry.date);
        if (existing) {
            this.db.prepare(`
        UPDATE WorkEntries SET
          Status = ?,
          StartTime = ?,
          EndTime = ?,
          LunchMinutes = ?,
          ProjectName = ?,
          Notes = ?,
          ScheduledMinutesOverride = ?,
          UpdatedAt = ?
        WHERE Date = ?
      `).run(entry.status, entry.startTime, entry.endTime, entry.lunchMinutes || 0, entry.projectName, entry.notes, entry.scheduledMinutesOverride, now, entry.date);
        }
        else {
            this.db.prepare(`
        INSERT INTO WorkEntries (
          Date, Status, StartTime, EndTime, LunchMinutes, ProjectName,
          Notes, ScheduledMinutesOverride, CreatedAt, UpdatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(entry.date, entry.status, entry.startTime, entry.endTime, entry.lunchMinutes || 0, entry.projectName, entry.notes, entry.scheduledMinutesOverride, now, now);
        }
    }
    deleteWorkEntry(date) {
        this.db.prepare('DELETE FROM WorkEntries WHERE Date = ?').run(date);
    }
    // --- MonthRecords ---
    getMonthRecord(year, month, defaultOpeningBalance = 0) {
        const row = this.db.prepare('SELECT * FROM MonthRecords WHERE Year = ? AND Month = ?').get(year, month);
        if (!row) {
            return {
                year,
                month,
                openingBalanceMinutes: defaultOpeningBalance,
                expectedMinutesOverride: null,
                openingBalanceWasEdited: false
            };
        }
        return {
            year: row.Year,
            month: row.Month,
            openingBalanceMinutes: row.OpeningBalanceMinutes,
            expectedMinutesOverride: row.ExpectedMinutesOverride,
            openingBalanceWasEdited: Boolean(row.OpeningBalanceWasEdited)
        };
    }
    saveMonthRecord(record) {
        this.db.prepare(`
      INSERT INTO MonthRecords (Year, Month, OpeningBalanceMinutes, ExpectedMinutesOverride, OpeningBalanceWasEdited)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(Year, Month) DO UPDATE SET
        OpeningBalanceMinutes = excluded.OpeningBalanceMinutes,
        ExpectedMinutesOverride = excluded.ExpectedMinutesOverride,
        OpeningBalanceWasEdited = excluded.OpeningBalanceWasEdited
    `).run(record.year, record.month, record.openingBalanceMinutes || 0, record.expectedMinutesOverride, record.openingBalanceWasEdited ? 1 : 0);
    }
    // --- Projects ---
    getProjects() {
        const rows = this.db.prepare('SELECT * FROM Projects ORDER BY Name ASC').all();
        return rows.map(r => ({
            id: r.Id,
            name: r.Name,
            isActive: Boolean(r.IsActive),
            isDefault: Boolean(r.IsDefault)
        }));
    }
    saveProject(project) {
        this.db.prepare(`
      INSERT INTO Projects (Id, Name, IsActive, IsDefault)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(Id) DO UPDATE SET
        Name = excluded.Name,
        IsActive = excluded.IsActive,
        IsDefault = excluded.IsDefault
    `).run(project.id, project.name, project.isActive ? 1 : 0, project.isDefault ? 1 : 0);
    }
    deleteProject(id) {
        this.db.prepare('DELETE FROM Projects WHERE Id = ?').run(id);
    }
    // --- Backups ---
    async createBackup(destinationFolder) {
        const folder = destinationFolder || path.dirname(this.dbPath);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(folder, `dagsverk-backup-${timestamp}.db`);
        await this.db.backup(backupPath);
        return backupPath;
    }
    restoreBackup(backupFilePath) {
        if (!fs.existsSync(backupFilePath)) {
            throw new Error(`Backup file does not exist: ${backupFilePath}`);
        }
        this.db.close();
        fs.copyFileSync(backupFilePath, this.dbPath);
        this.db = new better_sqlite3_1.default(this.dbPath);
    }
}
exports.DatabaseService = DatabaseService;
