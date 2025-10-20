import { Browser, BrowserContext, Page, chromium, firefox, webkit } from '@playwright/test';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { ConfigManager } from '../config/config';
import { AuthManager } from '../auth/login';
import { SessionManager } from '../auth/session-manager';
import { JobSearchEngine } from '../search/job-search';
import { JobApplicationEngine } from '../application/apply';
import { ApplicationTracker } from '../tracking/application-tracker';
import { AppConfig } from '../types/config.types';
import { SearchFilters, JobListing, ApplicationResult, ApplicationStatus } from '../types/job.types';

/**
 * Main orchestrator for the job application automation
 */
export class JobBot {
  private logger = Logger.getInstance();
  private config: AppConfig;
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private authManager: AuthManager | null = null;
  private sessionManager: SessionManager | null = null;
  private searchEngine: JobSearchEngine | null = null;
  private applicationEngine: JobApplicationEngine | null = null;
  private tracker: ApplicationTracker;

  constructor() {
    this.config = ConfigManager.getInstance().getConfig();
    this.tracker = new ApplicationTracker();
  }

  /**
   * Initialize the bot
   */
  public async initialize(): Promise<boolean> {
    try {
      this.logger.info('Initializing Job Bot');
      
      // Validate configuration
      const validation = ConfigManager.getInstance().validateConfig();
      if (!validation.isValid) {
        this.logger.error('Configuration validation failed', { errors: validation.errors });
        return false;
      }
      
      if (validation.warnings.length > 0) {
        this.logger.warn('Configuration warnings', { warnings: validation.warnings });
      }

      // Launch browser
      await this.launchBrowser();
      
      // Create browser context
      await this.createContext();
      
      // Create page
      await this.createPage();
      
      // Initialize managers
      this.initializeManagers();
      
      this.logger.info('Job Bot initialized successfully');
      return true;
      
    } catch (error) {
      this.logger.error('Failed to initialize Job Bot', error);
      return false;
    }
  }

  /**
   * Launch browser
   */
  private async launchBrowser(): Promise<void> {
    const browserOptions = {
      headless: this.config.browser.headless,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-dev-shm-usage',
        '--disable-extensions'
      ]
    };

    switch (this.config.browser.browser) {
      case 'firefox':
        this.browser = await firefox.launch(browserOptions);
        break;
      case 'webkit':
        this.browser = await webkit.launch(browserOptions);
        break;
      default:
        this.browser = await chromium.launch(browserOptions);
    }

    this.logger.debug(`Browser launched: ${this.config.browser.browser}`);
  }

  /**
   * Create browser context
   */
  private async createContext(): Promise<void> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    this.context = await this.browser.newContext({
      viewport: {
        width: this.config.browser.viewportWidth,
        height: this.config.browser.viewportHeight
      },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });

    this.logger.debug('Browser context created');
  }

  /**
   * Create page
   */
  private async createPage(): Promise<void> {
    if (!this.context) {
      throw new Error('Browser context not initialized');
    }

    this.page = await this.context.newPage();
    
    // Apply stealth configuration
    await SecurityUtils.addStealthConfig(this.page);
    
    this.logger.debug('Page created');
  }

  /**
   * Initialize managers
   */
  private initializeManagers(): void {
    if (!this.page || !this.context) {
      throw new Error('Page or context not initialized');
    }

    this.authManager = new AuthManager(this.page, this.config.auth);
    this.sessionManager = new SessionManager(this.context);
    this.searchEngine = new JobSearchEngine(this.page);
    this.applicationEngine = new JobApplicationEngine(this.page, this.config.application);

    this.logger.debug('Managers initialized');
  }

  /**
   * Run the job application automation
   */
  public async run(): Promise<void> {
    let sessionId: string | null = null;
    
    try {
      this.logger.info('Starting job application automation');
      
      // Start tracking session
      sessionId = this.tracker.startSession();
      
      // Load saved session if available
      await this.loadSavedSession();
      
      // Authenticate
      const authSuccess = await this.authenticate();
      if (!authSuccess) {
        throw new Error('Authentication failed');
      }
      
      // Save session after successful login
      await this.saveCurrentSession();
      
      // Search for jobs
      const jobs = await this.searchJobs();
      if (jobs.length === 0) {
        this.logger.warn('No jobs found matching criteria');
        return;
      }
      
      this.logger.info(`Found ${jobs.length} jobs to process`);
      
      // Apply to jobs
      await this.applyToJobs(jobs);
      
    } catch (error) {
      this.logger.error('Job automation run failed', error);
      this.tracker.trackError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      // End tracking session
      if (sessionId) {
        const session = this.tracker.endSession();
        if (session) {
          this.logger.info('Session completed', this.tracker.getCurrentSessionStats());
          
          // Generate and save report
          const report = this.tracker.generateSessionReport();
          this.logger.info('Session Report:\\n' + report);
        }
      }
      
      // Cleanup
      await this.cleanup();
    }
  }

  /**
   * Load saved session
   */
  private async loadSavedSession(): Promise<void> {
    try {
      if (this.sessionManager) {
        const loaded = await this.sessionManager.loadSession();
        if (loaded) {
          this.logger.info('Loaded saved session');
        }
      }
    } catch (error) {
      this.logger.debug('No saved session to load', error);
    }
  }

  /**
   * Save current session
   */
  private async saveCurrentSession(): Promise<void> {
    try {
      if (this.sessionManager) {
        await this.sessionManager.saveSession();
        this.logger.debug('Session saved');
      }
    } catch (error) {
      this.logger.warn('Failed to save session', error);
    }
  }

  /**
   * Authenticate with the job platform
   */
  private async authenticate(): Promise<boolean> {
    try {
      if (!this.authManager) {
        throw new Error('Auth manager not initialized');
      }

      this.logger.info('Starting authentication');
      
      const loginSuccess = await this.authManager.loginToLinkedIn();
      if (!loginSuccess) {
        return false;
      }
      
      // Navigate to jobs page
      const jobsNavSuccess = await this.authManager.navigateToJobs();
      if (!jobsNavSuccess) {
        this.logger.warn('Failed to navigate to jobs page, but continuing');
      }
      
      return true;
      
    } catch (error) {
      this.logger.error('Authentication failed', error);
      return false;
    }
  }

  /**
   * Search for jobs
   */
  private async searchJobs(): Promise<JobListing[]> {
    try {
      if (!this.searchEngine) {
        throw new Error('Search engine not initialized');
      }

      this.logger.info('Searching for jobs');
      
      const filters: SearchFilters = {
        keywords: this.config.jobSearch.keywords,
        location: this.config.jobSearch.location,
        experienceLevel: this.config.jobSearch.experienceLevel,
        jobType: this.config.jobSearch.jobType,
        datePosted: 'past-week',
        easyApplyOnly: this.config.jobSearch.easyApplyOnly
      };
      
      const searchResults = await this.searchEngine.searchJobs(filters);
      
      // Filter out jobs we've already applied to
      const newJobs = await this.filterAlreadyAppliedJobs(searchResults.jobs);
      
      return newJobs.slice(0, this.config.jobSearch.maxApplicationsPerRun);
      
    } catch (error) {
      this.logger.error('Job search failed', error);
      return [];
    }
  }

  /**
   * Filter out jobs already applied to
   */
  private async filterAlreadyAppliedJobs(jobs: JobListing[]): Promise<JobListing[]> {
    // This could be enhanced to check against a database of previously applied jobs
    // For now, we'll rely on the platform's "already applied" detection
    return jobs;
  }

  /**
   * Apply to jobs
   */
  private async applyToJobs(jobs: JobListing[]): Promise<void> {
    try {
      if (!this.applicationEngine) {
        throw new Error('Application engine not initialized');
      }

      this.logger.info(`Starting applications to ${jobs.length} jobs`);
      
      let appliedCount = 0;
      let successCount = 0;
      
      for (const job of jobs) {
        try {
          // Check if we should continue
          if (appliedCount >= this.config.jobSearch.maxApplicationsPerRun) {
            this.logger.info('Reached maximum applications per run');
            break;
          }
          
          // Check for bot detection
          if (this.page && await SecurityUtils.checkForDetection(this.page)) {
            this.logger.warn('Bot detection suspected, taking a break');
            await SecurityUtils.randomDelay(30000, 60000); // 30-60 second break
          }
          
          this.logger.info(`Applying to: ${job.title} at ${job.company}`);
          
          // Apply to job
          const result = await this.applicationEngine.applyToJob(job);
          
          // Track result
          this.tracker.trackApplication(result);
          
          appliedCount++;
          
          if (result.status === ApplicationStatus.SUCCESS) {
            successCount++;
          }
          
          // Log result
          this.logger.info(`Application result: ${result.status}`, {
            job: job.title,
            company: job.company,
            error: result.error
          });
          
          // Take screenshot if enabled
          if (this.config.safety.enableScreenshots && this.page) {
            await SecurityUtils.takeScreenshot(
              this.page, 
              `application-${result.status}-${job.id}`,
              this.config.safety.screenshotPath
            );
          }
          
          // Add delay between applications
          if (appliedCount < jobs.length) {
            await this.applicationEngine.addApplicationDelay();
          }
          
        } catch (error) {
          this.logger.error(`Failed to apply to ${job.title} at ${job.company}`, error);
          
          const errorResult: ApplicationResult = {
            jobId: job.id,
            jobTitle: job.title,
            company: job.company,
            status: ApplicationStatus.ERROR,
            timestamp: new Date(),
            error: error instanceof Error ? error.message : 'Unknown error'
          };
          
          this.tracker.trackApplication(errorResult);
          appliedCount++;
        }
      }
      
      this.logger.info(`Application batch completed: ${successCount}/${appliedCount} successful`);
      
    } catch (error) {
      this.logger.error('Job application process failed', error);
      throw error;
    }
  }

  /**
   * Run in dry-run mode (no actual applications)
   */
  public async dryRun(): Promise<void> {
    try {
      this.logger.info('Starting dry run mode');
      
      // Initialize without applying
      const initSuccess = await this.initialize();
      if (!initSuccess) {
        throw new Error('Initialization failed');
      }
      
      // Authenticate
      const authSuccess = await this.authenticate();
      if (!authSuccess) {
        throw new Error('Authentication failed');
      }
      
      // Search for jobs
      const jobs = await this.searchJobs();
      
      this.logger.info(`Dry run completed: Found ${jobs.length} jobs that would be processed`);
      
      // Log job details
      jobs.forEach((job, index) => {
        this.logger.info(`Job ${index + 1}: ${job.title} at ${job.company} (${job.location})`);
      });
      
    } catch (error) {
      this.logger.error('Dry run failed', error);
    } finally {
      await this.cleanup();
    }
  }

  /**
   * Get current status
   */
  public getStatus(): any {
    return {
      initialized: this.browser !== null,
      authenticated: this.authManager !== null,
      currentSession: this.tracker.getCurrentSessionStats(),
      config: {
        maxApplications: this.config.jobSearch.maxApplicationsPerRun,
        keywords: this.config.jobSearch.keywords,
        location: this.config.jobSearch.location,
        easyApplyOnly: this.config.jobSearch.easyApplyOnly
      }
    };
  }

  /**
   * Cleanup resources
   */
  public async cleanup(): Promise<void> {
    try {
      this.logger.info('Cleaning up resources');
      
      // Save session before closing
      await this.saveCurrentSession();
      
      // Close page
      if (this.page) {
        await this.page.close();
        this.page = null;
      }
      
      // Close context
      if (this.context) {
        await this.context.close();
        this.context = null;
      }
      
      // Close browser
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }
      
      this.logger.info('Cleanup completed');
      
    } catch (error) {
      this.logger.error('Cleanup failed', error);
    }
  }

  /**
   * Emergency stop
   */
  public async emergencyStop(): Promise<void> {
    this.logger.warn('Emergency stop initiated');
    
    try {
      // End current session
      this.tracker.endSession();
      
      // Force cleanup
      await this.cleanup();
      
    } catch (error) {
      this.logger.error('Emergency stop failed', error);
    }
  }
}

