import { Page } from '@playwright/test';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { JobListing, ApplicationResult, ApplicationStatus } from '../types/job.types';
import { ApplicationConfig } from '../types/config.types';
import { CVHandler } from './cv-handler';
import { FormFiller } from './form-filler';

/**
 * Job application automation engine
 */
export class JobApplicationEngine {
  private logger = Logger.getInstance();
  private page: Page;
  private config: ApplicationConfig;
  private cvHandler: CVHandler;
  private formFiller: FormFiller;

  constructor(page: Page, config: ApplicationConfig) {
    this.page = page;
    this.config = config;
    this.cvHandler = new CVHandler(page, config);
    this.formFiller = new FormFiller(page, config);
  }

  /**
   * Apply to a job listing
   */
  public async applyToJob(job: JobListing): Promise<ApplicationResult> {
    const startTime = Date.now();
    
    try {
      this.logger.info(`Starting application for: ${job.title} at ${job.company}`);
      
      // Check if it's an Easy Apply job
      if (!job.isEasyApply) {
        return this.createResult(job, ApplicationStatus.SKIPPED, 'Not an Easy Apply job');
      }
      
      // Navigate to job posting
      await this.navigateToJob(job);
      
      // Check if already applied
      if (await this.hasAlreadyApplied()) {
        return this.createResult(job, ApplicationStatus.ALREADY_APPLIED, 'Already applied to this job');
      }
      
      // Start Easy Apply process
      const applicationSuccess = await this.processEasyApply(job);
      
      if (applicationSuccess) {
        const duration = Date.now() - startTime;
        this.logger.logApplication(job.title, job.company, 'success', { duration });
        return this.createResult(job, ApplicationStatus.SUCCESS);
      } else {
        return this.createResult(job, ApplicationStatus.FAILED, 'Easy Apply process failed');
      }
      
    } catch (error) {
      this.logger.error(`Application failed for ${job.title} at ${job.company}`, error);
      await SecurityUtils.takeScreenshot(this.page, `application-error-${job.id}`);
      return this.createResult(job, ApplicationStatus.ERROR, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Navigate to job posting page
   */
  private async navigateToJob(job: JobListing): Promise<void> {
    try {
      await this.page.goto(job.url);
      await SecurityUtils.waitForNetworkIdle(this.page);
      
      // Wait for job details to load
      await this.page.waitForSelector('.job-details', { timeout: 15000 });
      
      // Simulate reading the job description
      const descriptionLength = await this.page.locator('.job-details').textContent().then(text => text?.length || 0);
      await SecurityUtils.simulateReadingTime(descriptionLength);
      
    } catch (error) {
      this.logger.error(`Failed to navigate to job: ${job.url}`, error);
      throw error;
    }
  }

  /**
   * Check if already applied to this job
   */
  private async hasAlreadyApplied(): Promise<boolean> {
    try {
      const appliedIndicators = [
        '.jobs-apply-button--applied',
        'button:has-text(\"Applied\")',
        '.job-details-jobs-unified-top-card__primary-description-container:has-text(\"Applied\")',
        '[data-test-id=\"applied-status\"]'
      ];
      
      for (const indicator of appliedIndicators) {
        try {
          await this.page.waitForSelector(indicator, { timeout: 2000 });
          this.logger.debug('Already applied indicator found');
          return true;
        } catch {
          continue;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.debug('Error checking application status', error);
      return false;
    }
  }

  /**
   * Process Easy Apply application
   */
  private async processEasyApply(job: JobListing): Promise<boolean> {
    try {
      // Click Easy Apply button
      await this.clickEasyApplyButton();
      
      // Wait for application modal to open
      await this.page.waitForSelector('.jobs-easy-apply-modal', { timeout: 10000 });
      await SecurityUtils.randomDelay(1000, 2000);
      
      // Process application steps
      let currentStep = 1;
      const maxSteps = 5; // Prevent infinite loops
      
      while (currentStep <= maxSteps) {
        this.logger.debug(`Processing application step ${currentStep}`);
        
        // Check if we're on the final review step
        if (await this.isReviewStep()) {
          return await this.submitApplication();
        }
        
        // Fill current step
        await this.fillCurrentStep();
        
        // Try to go to next step
        if (await this.goToNextStep()) {
          currentStep++;
          await SecurityUtils.randomDelay(1000, 3000);
        } else {
          // If can't go to next step, try to submit
          return await this.submitApplication();
        }
      }
      
      this.logger.warn('Reached maximum application steps without completion');
      return false;
      
    } catch (error) {
      this.logger.error('Easy Apply process failed', error);
      await SecurityUtils.takeScreenshot(this.page, 'easy-apply-error');
      return false;
    }
  }

  /**
   * Click the Easy Apply button
   */
  private async clickEasyApplyButton(): Promise<void> {
    const easyApplySelectors = [
      '.jobs-apply-button[aria-label*=\"Easy Apply\"]',
      'button[data-test-id=\"easy-apply-button\"]',
      'button:has-text(\"Easy Apply\")',
      '.jobs-apply-button--top-card'
    ];
    
    for (const selector of easyApplySelectors) {
      try {
        await this.page.waitForSelector(selector, { timeout: 3000 });
        await SecurityUtils.humanLikeClick(this.page, selector);
        this.logger.debug('Easy Apply button clicked');
        return;
      } catch {
        continue;
      }
    }
    
    throw new Error('Easy Apply button not found');
  }

  /**
   * Check if we're on the review/submit step
   */
  private async isReviewStep(): Promise<boolean> {
    const reviewIndicators = [
      'button[aria-label*=\"Submit application\"]',
      'button[data-test-id=\"submit-application\"]',
      'button:has-text(\"Submit application\")',
      '.jobs-easy-apply-modal__review-step',
      'h3:has-text(\"Review your application\")'
    ];
    
    for (const indicator of reviewIndicators) {
      try {
        await this.page.waitForSelector(indicator, { timeout: 1000 });
        return true;
      } catch {
        continue;
      }
    }
    
    return false;
  }

  /**
   * Fill the current application step
   */
  private async fillCurrentStep(): Promise<void> {
    try {
      // Handle CV upload
      await this.cvHandler.handleCVUpload();
      
      // Fill form fields
      await this.formFiller.fillVisibleFields();
      
      // Handle cover letter
      if (!this.config.skipCoverLetter) {
        await this.handleCoverLetter();
      }
      
      // Handle additional questions
      await this.handleAdditionalQuestions();
      
    } catch (error) {
      this.logger.warn('Error filling application step', error);
      // Continue anyway - some fields might be optional
    }
  }

  /**
   * Handle cover letter section
   */
  private async handleCoverLetter(): Promise<void> {
    try {
      const coverLetterSelectors = [
        'textarea[name*=\"coverLetter\"]',
        'textarea[aria-label*=\"cover letter\"]',
        '.jobs-easy-apply-form-section__grouping textarea'
      ];
      
      for (const selector of coverLetterSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 2000 });
          
          const coverLetter = this.generateCoverLetter();
          await SecurityUtils.humanLikeType(this.page, selector, coverLetter);
          
          this.logger.debug('Cover letter filled');
          return;
          
        } catch {
          continue;
        }
      }
      
    } catch (error) {
      this.logger.debug('No cover letter field found or error filling it', error);
    }
  }

  /**
   * Generate a basic cover letter
   */
  private generateCoverLetter(): string {
    return `Dear Hiring Manager,

I am writing to express my strong interest in this Test Automation position. With my background in software testing and automation, I am confident I can contribute effectively to your team.

My experience includes:
- Automated testing frameworks and tools
- Test case design and execution
- Quality assurance processes
- Continuous integration and deployment

I am excited about the opportunity to bring my skills to your organization and help ensure the quality of your software products.

Thank you for considering my application.

Best regards`;
  }

  /**
   * Handle additional questions in the application
   */
  private async handleAdditionalQuestions(): Promise<void> {
    try {
      // Look for common question patterns
      const questionSelectors = [
        '.jobs-easy-apply-form-section__grouping',
        '.fb-form-element',
        '.jobs-easy-apply-form-element'
      ];
      
      for (const sectionSelector of questionSelectors) {
        const sections = await this.page.locator(sectionSelector).all();
        
        for (const section of sections) {
          await this.handleQuestionSection(section);
        }
      }
      
    } catch (error) {
      this.logger.debug('Error handling additional questions', error);
    }
  }

  /**
   * Handle individual question section
   */
  private async handleQuestionSection(section: any): Promise<void> {
    try {
      // Handle dropdowns
      const dropdowns = await section.locator('select').all();
      for (const dropdown of dropdowns) {
        await this.handleDropdownQuestion(dropdown);
      }
      
      // Handle radio buttons
      const radioGroups = await section.locator('input[type=\"radio\"]').all();
      if (radioGroups.length > 0) {
        await this.handleRadioQuestion(radioGroups);
      }
      
      // Handle checkboxes
      const checkboxes = await section.locator('input[type=\"checkbox\"]').all();
      for (const checkbox of checkboxes) {
        await this.handleCheckboxQuestion(checkbox);
      }
      
      // Handle text inputs
      const textInputs = await section.locator('input[type=\"text\"], input[type=\"number\"]').all();
      for (const input of textInputs) {
        await this.handleTextQuestion(input);
      }
      
    } catch (error) {
      this.logger.debug('Error handling question section', error);
    }
  }

  /**
   * Handle dropdown questions
   */
  private async handleDropdownQuestion(dropdown: any): Promise<void> {
    try {
      const options = await dropdown.locator('option').all();
      if (options.length > 1) {
        // Select a reasonable option (usually the second one, skipping "Select...")
        await dropdown.selectOption({ index: 1 });
        await SecurityUtils.randomDelay(300, 700);
      }
    } catch (error) {
      this.logger.debug('Error handling dropdown question', error);
    }
  }

  /**
   * Handle radio button questions
   */
  private async handleRadioQuestion(radioButtons: any[]): Promise<void> {
    try {
      if (radioButtons.length > 0) {
        // Select the first option by default
        await radioButtons[0].click();
        await SecurityUtils.randomDelay(300, 700);
      }
    } catch (error) {
      this.logger.debug('Error handling radio question', error);
    }
  }

  /**
   * Handle checkbox questions
   */
  private async handleCheckboxQuestion(checkbox: any): Promise<void> {
    try {
      const label = await checkbox.getAttribute('aria-label') || '';
      
      // Check boxes for positive responses
      if (label.toLowerCase().includes('authorize') || 
          label.toLowerCase().includes('eligible') ||
          label.toLowerCase().includes('willing')) {
        await checkbox.check();
        await SecurityUtils.randomDelay(300, 700);
      }
    } catch (error) {
      this.logger.debug('Error handling checkbox question', error);
    }
  }

  /**
   * Handle text input questions
   */
  private async handleTextQuestion(input: any): Promise<void> {
    try {
      const label = await input.getAttribute('aria-label') || '';
      const placeholder = await input.getAttribute('placeholder') || '';
      const context = (label + ' ' + placeholder).toLowerCase();
      
      let value = '';
      
      if (context.includes('salary') || context.includes('compensation')) {
        value = 'Negotiable';
      } else if (context.includes('experience') || context.includes('years')) {
        value = '3';
      } else if (context.includes('notice') || context.includes('availability')) {
        value = '2 weeks';
      } else if (context.includes('website') || context.includes('portfolio')) {
        value = 'Available upon request';
      }
      
      if (value) {
        await SecurityUtils.humanLikeType(this.page, input, value);
      }
      
    } catch (error) {
      this.logger.debug('Error handling text question', error);
    }
  }

  /**
   * Go to next step in application
   */
  private async goToNextStep(): Promise<boolean> {
    try {
      const nextButtons = [
        'button[aria-label*=\"Continue\"]',
        'button[data-test-id=\"continue-button\"]',
        'button:has-text(\"Next\")',
        'button:has-text(\"Continue\")',
        '.jobs-easy-apply-modal__next-button'
      ];
      
      for (const buttonSelector of nextButtons) {
        try {
          await this.page.waitForSelector(buttonSelector, { timeout: 2000 });
          
          if (await this.page.locator(buttonSelector).isEnabled()) {
            await SecurityUtils.humanLikeClick(this.page, buttonSelector);
            await SecurityUtils.waitForNetworkIdle(this.page);
            return true;
          }
          
        } catch {
          continue;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.debug('Error going to next step', error);
      return false;
    }
  }

  /**
   * Submit the application
   */
  private async submitApplication(): Promise<boolean> {
    try {
      this.logger.info('Submitting application');
      
      const submitButtons = [
        'button[aria-label*=\"Submit application\"]',
        'button[data-test-id=\"submit-application\"]',
        'button:has-text(\"Submit application\")',
        '.jobs-easy-apply-modal__submit-button'
      ];
      
      for (const buttonSelector of submitButtons) {
        try {
          await this.page.waitForSelector(buttonSelector, { timeout: 3000 });
          
          if (await this.page.locator(buttonSelector).isEnabled()) {
            await SecurityUtils.humanLikeClick(this.page, buttonSelector);
            
            // Wait for submission confirmation
            await SecurityUtils.randomDelay(2000, 4000);
            
            // Check for success confirmation
            if (await this.isApplicationSubmitted()) {
              this.logger.info('Application submitted successfully');
              return true;
            }
          }
          
        } catch {
          continue;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.error('Error submitting application', error);
      return false;
    }
  }

  /**
   * Check if application was successfully submitted
   */
  private async isApplicationSubmitted(): Promise<boolean> {
    try {
      const successIndicators = [
        '.jobs-easy-apply-modal__success',
        'h3:has-text(\"Application sent\")',
        'h3:has-text(\"Your application was sent\")',
        '.artdeco-inline-feedback--success',
        '[data-test-id=\"application-success\"]'
      ];
      
      for (const indicator of successIndicators) {
        try {
          await this.page.waitForSelector(indicator, { timeout: 5000 });
          return true;
        } catch {
          continue;
        }
      }
      
      // Check if modal closed (another success indicator)
      try {
        await this.page.waitForSelector('.jobs-easy-apply-modal', { state: 'detached', timeout: 3000 });
        return true;
      } catch {
        // Modal still open
      }
      
      return false;
      
    } catch (error) {
      this.logger.debug('Error checking submission status', error);
      return false;
    }
  }

  /**
   * Create application result
   */
  private createResult(job: JobListing, status: ApplicationStatus, error?: string): ApplicationResult {
    const result: ApplicationResult = {
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      status,
      timestamp: new Date(),
      error
    };
    
    return result;
  }

  /**
   * Add delay between applications
   */
  public async addApplicationDelay(): Promise<void> {
    const delay = Math.floor(
      Math.random() * (this.config.applicationDelayMax - this.config.applicationDelayMin + 1)
    ) + this.config.applicationDelayMin;
    
    this.logger.debug(`Adding application delay: ${delay}ms`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

