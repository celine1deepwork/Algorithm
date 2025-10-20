import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { AppConfig, ValidationResult } from '../types/config.types';

// Load environment variables
dotenv.config();

/**
 * Configuration manager for the job automation system
 */
export class ConfigManager {
  private static instance: ConfigManager;
  private config: AppConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  /**
   * Load configuration from environment variables
   */
  private loadConfig(): AppConfig {
    return {
      auth: {
        email: process.env.LINKEDIN_EMAIL || '',
        password: process.env.LINKEDIN_PASSWORD || ''
      },
      jobSearch: {
        keywords: this.parseStringArray(process.env.JOB_KEYWORDS || 'Test Automation'),
        location: process.env.LOCATION || 'United States',
        experienceLevel: this.parseStringArray(process.env.EXPERIENCE_LEVEL || 'entry,associate,mid-senior'),
        jobType: this.parseStringArray(process.env.JOB_TYPE || 'full-time'),
        maxApplicationsPerRun: parseInt(process.env.MAX_APPLICATIONS_PER_RUN || '10'),
        easyApplyOnly: process.env.EASY_APPLY_ONLY === 'true'
      },
      application: {
        cvFilePath: process.env.CV_FILE_PATH || './assets/resume.pdf',
        applicationDelayMin: parseInt(process.env.APPLICATION_DELAY_MIN || '5000'),
        applicationDelayMax: parseInt(process.env.APPLICATION_DELAY_MAX || '15000'),
        skipCoverLetter: process.env.SKIP_COVER_LETTER === 'true'
      },
      browser: {
        headless: process.env.HEADLESS === 'true',
        browser: (process.env.BROWSER as 'chromium' | 'firefox' | 'webkit') || 'chromium',
        viewportWidth: parseInt(process.env.VIEWPORT_WIDTH || '1920'),
        viewportHeight: parseInt(process.env.VIEWPORT_HEIGHT || '1080')
      },
      logging: {
        level: (process.env.LOG_LEVEL as 'error' | 'warn' | 'info' | 'debug') || 'info',
        toFile: process.env.LOG_TO_FILE === 'true',
        filePath: process.env.LOG_FILE_PATH || './logs/job-automation.log'
      },
      safety: {
        dryRun: process.env.DRY_RUN === 'true',
        enableScreenshots: process.env.ENABLE_SCREENSHOTS === 'true',
        screenshotPath: process.env.SCREENSHOT_PATH || './logs/screenshots',
        requestDelayMin: parseInt(process.env.REQUEST_DELAY_MIN || '2000'),
        requestDelayMax: parseInt(process.env.REQUEST_DELAY_MAX || '5000'),
        maxRetries: parseInt(process.env.MAX_RETRIES || '3')
      },
      platform: {
        baseUrl: process.env.LINKEDIN_BASE_URL || 'https://www.linkedin.com',
        name: 'linkedin'
      }
    };
  }

  /**
   * Parse comma-separated string into array
   */
  private parseStringArray(value: string): string[] {
    return value.split(',').map(item => item.trim()).filter(item => item.length > 0);
  }

  /**
   * Get the current configuration
   */
  public getConfig(): AppConfig {
    return { ...this.config };
  }

  /**
   * Update configuration values
   */
  public updateConfig(updates: Partial<AppConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  /**
   * Validate the current configuration
   */
  public validateConfig(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate authentication
    if (!this.config.auth.email) {
      errors.push('LinkedIn email is required');
    }
    if (!this.config.auth.password) {
      errors.push('LinkedIn password is required');
    }

    // Validate CV file
    if (!fs.existsSync(this.config.application.cvFilePath)) {
      errors.push(`CV file not found at: ${this.config.application.cvFilePath}`);
    }

    // Validate job search parameters
    if (this.config.jobSearch.keywords.length === 0) {
      warnings.push('No job keywords specified, using default');
    }

    if (this.config.jobSearch.maxApplicationsPerRun <= 0) {
      errors.push('Max applications per run must be greater than 0');
    }

    // Validate directories
    const logDir = path.dirname(this.config.logging.filePath);
    if (!fs.existsSync(logDir)) {
      try {
        fs.mkdirSync(logDir, { recursive: true });
      } catch (error) {
        errors.push(`Cannot create log directory: ${logDir}`);
      }
    }

    const screenshotDir = this.config.safety.screenshotPath;
    if (!fs.existsSync(screenshotDir)) {
      try {
        fs.mkdirSync(screenshotDir, { recursive: true });
      } catch (error) {
        errors.push(`Cannot create screenshot directory: ${screenshotDir}`);
      }
    }

    // Validate delays
    if (this.config.application.applicationDelayMin >= this.config.application.applicationDelayMax) {
      warnings.push('Application delay min should be less than max');
    }

    if (this.config.safety.requestDelayMin >= this.config.safety.requestDelayMax) {
      warnings.push('Request delay min should be less than max');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Create example configuration file
   */
  public static createExampleConfig(): void {
    const examplePath = '.env.example';
    if (!fs.existsSync(examplePath)) {
      console.log('Example configuration file already exists');
      return;
    }

    console.log(`Created example configuration file: ${examplePath}`);
    console.log('Please copy it to .env and fill in your credentials');
  }
}

