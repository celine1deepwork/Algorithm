import { Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { ApplicationConfig } from '../types/config.types';

/**
 * CV/Resume upload handler
 */
export class CVHandler {
  private logger = Logger.getInstance();
  private page: Page;
  private config: ApplicationConfig;

  constructor(page: Page, config: ApplicationConfig) {
    this.page = page;
    this.config = config;
  }

  /**
   * Handle CV upload in application forms
   */
  public async handleCVUpload(): Promise<boolean> {
    try {
      // Check if CV file exists
      if (!this.validateCVFile()) {
        this.logger.error(`CV file not found: ${this.config.cvFilePath}`);
        return false;
      }

      // Look for file upload elements
      const uploadHandled = await this.findAndUploadCV();
      
      if (uploadHandled) {
        this.logger.info('CV uploaded successfully');
        return true;
      } else {
        this.logger.debug('No CV upload field found in current step');
        return true; // Not an error if no upload field is present
      }
      
    } catch (error) {
      this.logger.error('CV upload failed', error);
      return false;
    }
  }

  /**
   * Validate that CV file exists and is accessible
   */
  private validateCVFile(): boolean {
    try {
      if (!fs.existsSync(this.config.cvFilePath)) {
        return false;
      }
      
      const stats = fs.statSync(this.config.cvFilePath);
      if (!stats.isFile()) {
        return false;
      }
      
      // Check file size (LinkedIn has a 5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (stats.size > maxSize) {
        this.logger.warn(`CV file is too large: ${stats.size} bytes (max: ${maxSize})`);
        return false;
      }
      
      // Check file extension
      const ext = path.extname(this.config.cvFilePath).toLowerCase();
      const allowedExtensions = ['.pdf', '.doc', '.docx'];
      if (!allowedExtensions.includes(ext)) {
        this.logger.warn(`CV file extension not supported: ${ext}`);
        return false;
      }
      
      return true;
      
    } catch (error) {
      this.logger.error('Error validating CV file', error);
      return false;
    }
  }

  /**
   * Find and handle CV upload fields
   */
  private async findAndUploadCV(): Promise<boolean> {
    try {
      // Common selectors for file upload inputs
      const uploadSelectors = [
        'input[type=\"file\"][accept*=\".pdf\"]',
        'input[type=\"file\"][accept*=\".doc\"]',
        'input[type=\"file\"][name*=\"resume\"]',
        'input[type=\"file\"][name*=\"cv\"]',
        'input[type=\"file\"][aria-label*=\"resume\"]',
        'input[type=\"file\"][aria-label*=\"CV\"]',
        'input[type=\"file\"][data-test-id*=\"resume\"]',
        'input[type=\"file\"][data-test-id*=\"cv\"]',
        '.jobs-document-upload input[type=\"file\"]',
        '.file-input input[type=\"file\"]'
      ];

      for (const selector of uploadSelectors) {
        try {
          const fileInput = await this.page.locator(selector).first();
          
          if (await fileInput.count() > 0) {
            await this.uploadFile(fileInput);
            return true;
          }
          
        } catch (error) {
          this.logger.debug(`Upload selector ${selector} not found or failed`, error);
          continue;
        }
      }

      // Try to find upload buttons/areas that might trigger file dialogs
      return await this.handleUploadButtons();
      
    } catch (error) {
      this.logger.error('Error finding CV upload field', error);
      return false;
    }
  }

  /**
   * Handle upload buttons that trigger file dialogs
   */
  private async handleUploadButtons(): Promise<boolean> {
    try {
      const uploadButtonSelectors = [
        'button[aria-label*=\"Upload resume\"]',
        'button[aria-label*=\"Upload CV\"]',
        'button:has-text(\"Upload resume\")',
        'button:has-text(\"Upload CV\")',
        'button:has-text(\"Choose file\")',
        '.jobs-document-upload-redesign-card__upload-button',
        '.document-upload__upload-button',
        '[data-test-id=\"resume-upload-button\"]'
      ];

      for (const selector of uploadButtonSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 2000 });
          
          // Set up file chooser handler before clicking
          const fileChooserPromise = this.page.waitForEvent('filechooser', { timeout: 5000 });
          
          await SecurityUtils.humanLikeClick(this.page, selector);
          
          const fileChooser = await fileChooserPromise;
          await fileChooser.setFiles(this.config.cvFilePath);
          
          // Wait for upload to complete
          await this.waitForUploadCompletion();
          
          this.logger.debug(`CV uploaded via button: ${selector}`);
          return true;
          
        } catch (error) {
          this.logger.debug(`Upload button ${selector} not found or failed`, error);
          continue;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.error('Error handling upload buttons', error);
      return false;
    }
  }

  /**
   * Upload file to input element
   */
  private async uploadFile(fileInput: any): Promise<void> {
    try {
      await fileInput.setInputFiles(this.config.cvFilePath);
      
      // Wait for upload to complete
      await this.waitForUploadCompletion();
      
      this.logger.debug('File uploaded to input element');
      
    } catch (error) {
      this.logger.error('Error uploading file to input', error);
      throw error;
    }
  }

  /**
   * Wait for upload completion indicators
   */
  private async waitForUploadCompletion(): Promise<void> {
    try {
      // Wait for upload progress or completion indicators
      const completionIndicators = [
        '.upload-progress[aria-valuenow=\"100\"]',
        '.upload-complete',
        '.file-uploaded',
        '.document-upload-success',
        '[data-test-id=\"upload-success\"]',
        '.artdeco-inline-feedback--success'
      ];

      // Wait for any completion indicator
      for (const indicator of completionIndicators) {
        try {
          await this.page.waitForSelector(indicator, { timeout: 10000 });
          this.logger.debug(`Upload completion detected: ${indicator}`);
          return;
        } catch {
          continue;
        }
      }

      // If no specific indicator found, wait for network idle
      await SecurityUtils.waitForNetworkIdle(this.page, 10000);
      
      // Additional delay to ensure upload is processed
      await SecurityUtils.randomDelay(2000, 4000);
      
    } catch (error) {
      this.logger.warn('Upload completion check failed, continuing anyway', error);
      // Continue anyway - upload might have succeeded
    }
  }

  /**
   * Check if CV is already uploaded
   */
  public async isCVAlreadyUploaded(): Promise<boolean> {
    try {
      const uploadedIndicators = [
        '.uploaded-document',
        '.resume-uploaded',
        '.cv-uploaded',
        '[data-test-id=\"uploaded-resume\"]',
        '.document-upload-card--uploaded',
        '.file-upload-success'
      ];

      for (const indicator of uploadedIndicators) {
        try {
          await this.page.waitForSelector(indicator, { timeout: 1000 });
          this.logger.debug('CV already uploaded');
          return true;
        } catch {
          continue;
        }
      }

      // Check for file names in the page
      const pageContent = await this.page.content();
      const fileName = path.basename(this.config.cvFilePath);
      
      if (pageContent.includes(fileName)) {
        this.logger.debug('CV filename found in page content');
        return true;
      }

      return false;
      
    } catch (error) {
      this.logger.debug('Error checking if CV is uploaded', error);
      return false;
    }
  }

  /**
   * Remove uploaded CV if needed
   */
  public async removeCVIfNeeded(): Promise<boolean> {
    try {
      const removeSelectors = [
        'button[aria-label*=\"Remove resume\"]',
        'button[aria-label*=\"Remove CV\"]',
        'button[aria-label*=\"Delete\"]',
        '.remove-document-button',
        '[data-test-id=\"remove-resume\"]'
      ];

      for (const selector of removeSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 1000 });
          await SecurityUtils.humanLikeClick(this.page, selector);
          
          this.logger.debug('Existing CV removed');
          return true;
          
        } catch {
          continue;
        }
      }

      return false;
      
    } catch (error) {
      this.logger.debug('Error removing CV', error);
      return false;
    }
  }

  /**
   * Get CV file information
   */
  public getCVInfo(): any {
    try {
      if (!fs.existsSync(this.config.cvFilePath)) {
        return null;
      }

      const stats = fs.statSync(this.config.cvFilePath);
      
      return {
        path: this.config.cvFilePath,
        name: path.basename(this.config.cvFilePath),
        size: stats.size,
        sizeFormatted: this.formatFileSize(stats.size),
        extension: path.extname(this.config.cvFilePath),
        lastModified: stats.mtime
      };
      
    } catch (error) {
      this.logger.error('Error getting CV info', error);
      return null;
    }
  }

  /**
   * Format file size for display
   */
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Validate CV content (basic checks)
   */
  public async validateCVContent(): Promise<{ isValid: boolean; warnings: string[] }> {
    const warnings: string[] = [];
    
    try {
      const cvInfo = this.getCVInfo();
      
      if (!cvInfo) {
        return { isValid: false, warnings: ['CV file not found'] };
      }

      // Check file size
      if (cvInfo.size < 1024) { // Less than 1KB
        warnings.push('CV file seems very small, might be empty');
      }

      if (cvInfo.size > 5 * 1024 * 1024) { // Larger than 5MB
        warnings.push('CV file is very large, might be rejected by some platforms');
      }

      // Check file age
      const ageInDays = (Date.now() - cvInfo.lastModified.getTime()) / (1000 * 60 * 60 * 24);
      if (ageInDays > 365) {
        warnings.push('CV file is over a year old, consider updating');
      }

      return {
        isValid: warnings.length === 0 || warnings.every(w => !w.includes('not found')),
        warnings
      };
      
    } catch (error) {
      this.logger.error('Error validating CV content', error);
      return { isValid: false, warnings: ['Error validating CV file'] };
    }
  }
}

