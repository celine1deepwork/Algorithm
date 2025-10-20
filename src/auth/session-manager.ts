import { BrowserContext, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../utils/logger';

/**
 * Session manager for maintaining login state across runs
 */
export class SessionManager {
  private logger = Logger.getInstance();
  private sessionPath: string;
  private context: BrowserContext;

  constructor(context: BrowserContext, sessionPath: string = './logs/session') {
    this.context = context;
    this.sessionPath = sessionPath;
    this.ensureSessionDirectory();
  }

  /**
   * Ensure session directory exists
   */
  private ensureSessionDirectory(): void {
    if (!fs.existsSync(this.sessionPath)) {
      fs.mkdirSync(this.sessionPath, { recursive: true });
    }
  }

  /**
   * Save current session state
   */
  public async saveSession(sessionName: string = 'default'): Promise<boolean> {
    try {
      this.logger.info(`Saving session: ${sessionName}`);
      
      const sessionFile = path.join(this.sessionPath, `${sessionName}.json`);
      
      // Get cookies and local storage
      const cookies = await this.context.cookies();
      const pages = this.context.pages();
      
      const sessionData = {
        cookies,
        timestamp: new Date().toISOString(),
        userAgent: await pages[0]?.evaluate(() => navigator.userAgent),
        url: pages[0]?.url()
      };
      
      // Save session data
      fs.writeFileSync(sessionFile, JSON.stringify(sessionData, null, 2));
      
      this.logger.info(`Session saved successfully: ${sessionFile}`);
      return true;
      
    } catch (error) {
      this.logger.error('Failed to save session', error);
      return false;
    }
  }

  /**
   * Load saved session state
   */
  public async loadSession(sessionName: string = 'default'): Promise<boolean> {
    try {
      const sessionFile = path.join(this.sessionPath, `${sessionName}.json`);
      
      if (!fs.existsSync(sessionFile)) {
        this.logger.info(`No saved session found: ${sessionName}`);
        return false;
      }
      
      this.logger.info(`Loading session: ${sessionName}`);
      
      const sessionData = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
      
      // Check if session is not too old (24 hours)
      const sessionAge = Date.now() - new Date(sessionData.timestamp).getTime();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (sessionAge > maxAge) {
        this.logger.warn(`Session is too old (${Math.round(sessionAge / (60 * 60 * 1000))} hours), skipping load`);
        return false;
      }
      
      // Restore cookies
      if (sessionData.cookies && sessionData.cookies.length > 0) {
        await this.context.addCookies(sessionData.cookies);
        this.logger.info(`Restored ${sessionData.cookies.length} cookies`);
      }
      
      this.logger.info('Session loaded successfully');
      return true;
      
    } catch (error) {
      this.logger.error('Failed to load session', error);
      return false;
    }
  }

  /**
   * Clear saved session
   */
  public clearSession(sessionName: string = 'default'): boolean {
    try {
      const sessionFile = path.join(this.sessionPath, `${sessionName}.json`);
      
      if (fs.existsSync(sessionFile)) {
        fs.unlinkSync(sessionFile);
        this.logger.info(`Session cleared: ${sessionName}`);
        return true;
      }
      
      return false;
      
    } catch (error) {
      this.logger.error('Failed to clear session', error);
      return false;
    }
  }

  /**
   * List available sessions
   */
  public listSessions(): string[] {
    try {
      const files = fs.readdirSync(this.sessionPath);
      return files
        .filter(file => file.endsWith('.json'))
        .map(file => path.basename(file, '.json'));
        
    } catch (error) {
      this.logger.error('Failed to list sessions', error);
      return [];
    }
  }

  /**
   * Get session info
   */
  public getSessionInfo(sessionName: string = 'default'): any {
    try {
      const sessionFile = path.join(this.sessionPath, `${sessionName}.json`);
      
      if (!fs.existsSync(sessionFile)) {
        return null;
      }
      
      const sessionData = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
      const sessionAge = Date.now() - new Date(sessionData.timestamp).getTime();
      
      return {
        name: sessionName,
        timestamp: sessionData.timestamp,
        ageHours: Math.round(sessionAge / (60 * 60 * 1000)),
        cookieCount: sessionData.cookies?.length || 0,
        url: sessionData.url,
        userAgent: sessionData.userAgent
      };
      
    } catch (error) {
      this.logger.error('Failed to get session info', error);
      return null;
    }
  }

  /**
   * Validate current session
   */
  public async validateSession(page: Page): Promise<boolean> {
    try {
      // Check if we can access a protected page
      const currentUrl = page.url();
      
      // Navigate to a page that requires authentication
      await page.goto('https://www.linkedin.com/feed/');
      await page.waitForTimeout(3000);
      
      // Check if we're redirected to login
      const newUrl = page.url();
      const isValid = !newUrl.includes('/login') && !newUrl.includes('/uas/login');
      
      if (!isValid) {
        this.logger.warn('Session validation failed - redirected to login');
      } else {
        this.logger.info('Session validation successful');
      }
      
      return isValid;
      
    } catch (error) {
      this.logger.error('Session validation error', error);
      return false;
    }
  }

  /**
   * Auto-save session periodically
   */
  public startAutoSave(intervalMinutes: number = 30, sessionName: string = 'default'): NodeJS.Timeout {
    const interval = intervalMinutes * 60 * 1000;
    
    this.logger.info(`Starting auto-save every ${intervalMinutes} minutes`);
    
    return setInterval(async () => {
      await this.saveSession(sessionName);
    }, interval);
  }

  /**
   * Stop auto-save
   */
  public stopAutoSave(intervalId: NodeJS.Timeout): void {
    clearInterval(intervalId);
    this.logger.info('Auto-save stopped');
  }

  /**
   * Clean old sessions
   */
  public cleanOldSessions(maxAgeHours: number = 168): number { // 7 days default
    try {
      const sessions = this.listSessions();
      let cleaned = 0;
      
      for (const sessionName of sessions) {
        const info = this.getSessionInfo(sessionName);
        if (info && info.ageHours > maxAgeHours) {
          this.clearSession(sessionName);
          cleaned++;
        }
      }
      
      if (cleaned > 0) {
        this.logger.info(`Cleaned ${cleaned} old sessions`);
      }
      
      return cleaned;
      
    } catch (error) {
      this.logger.error('Failed to clean old sessions', error);
      return 0;
    }
  }
}

