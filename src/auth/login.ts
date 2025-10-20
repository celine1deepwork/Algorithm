import { Page, Browser } from '@playwright/test';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { AuthConfig } from '../types/config.types';

/**
 * Authentication manager for job platforms
 */
export class AuthManager {
  private logger = Logger.getInstance();
  private page: Page;
  private config: AuthConfig;

  constructor(page: Page, config: AuthConfig) {
    this.page = page;
    this.config = config;
  }

  /**
   * Login to LinkedIn
   */
  public async loginToLinkedIn(): Promise<boolean> {
    try {
      this.logger.info('Starting LinkedIn login process');
      
      // Navigate to LinkedIn login page
      await this.page.goto('https://www.linkedin.com/login');
      await SecurityUtils.waitForNetworkIdle(this.page);
      
      // Apply stealth configuration
      await SecurityUtils.addStealthConfig(this.page);
      
      // Check if already logged in
      if (await this.isLoggedIn()) {
        this.logger.info('Already logged in to LinkedIn');
        return true;
      }

      // Fill email field
      await this.page.waitForSelector('#username', { timeout: 10000 });
      await SecurityUtils.humanLikeType(this.page, '#username', this.config.email);
      
      // Fill password field
      await SecurityUtils.humanLikeType(this.page, '#password', this.config.password);
      
      // Click login button
      await SecurityUtils.humanLikeClick(this.page, 'button[type=\"submit\"]');
      
      // Wait for navigation or error
      await SecurityUtils.randomDelay(2000, 4000);
      
      // Check for CAPTCHA or security challenges
      if (await this.handleSecurityChallenge()) {
        this.logger.warn('Security challenge detected, manual intervention may be required');
        await SecurityUtils.takeScreenshot(this.page, 'security-challenge');
        return false;
      }
      
      // Verify login success
      const loginSuccess = await this.isLoggedIn();
      
      if (loginSuccess) {
        this.logger.logAuth('success', 'linkedin');
        await SecurityUtils.takeScreenshot(this.page, 'login-success');
      } else {
        this.logger.logAuth('failed', 'linkedin');
        await SecurityUtils.takeScreenshot(this.page, 'login-failed');
      }
      
      return loginSuccess;
      
    } catch (error) {
      this.logger.error('LinkedIn login failed', error);
      await SecurityUtils.takeScreenshot(this.page, 'login-error');
      return false;
    }
  }

  /**
   * Check if user is already logged in
   */
  private async isLoggedIn(): Promise<boolean> {
    try {
      // Wait a bit for page to load
      await SecurityUtils.randomDelay(1000, 2000);
      
      // Check for LinkedIn feed or profile indicators
      const indicators = [
        'nav[aria-label=\"Primary Navigation\"]',
        '.global-nav',
        '[data-test-global-nav]',
        '.feed-container',
        '.application-outlet'
      ];
      
      for (const indicator of indicators) {
        try {
          await this.page.waitForSelector(indicator, { timeout: 3000 });
          this.logger.debug(`Login indicator found: ${indicator}`);
          return true;
        } catch {
          // Continue checking other indicators
        }
      }
      
      // Check URL patterns
      const url = this.page.url();
      const loggedInPatterns = [
        '/feed/',
        '/in/',
        '/jobs/',
        '/mynetwork/',
        '/messaging/'
      ];
      
      for (const pattern of loggedInPatterns) {
        if (url.includes(pattern)) {
          this.logger.debug(`Login URL pattern found: ${pattern}`);
          return true;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.debug('Error checking login status', error);
      return false;
    }
  }

  /**
   * Handle security challenges like CAPTCHA
   */
  private async handleSecurityChallenge(): Promise<boolean> {
    try {
      // Check for common security challenge indicators
      const challengeSelectors = [
        '[data-test-id=\"captcha\"]',
        '.challenge-page',
        '.security-challenge',
        '#captcha',
        '.recaptcha',
        '[aria-label*=\"captcha\"]',
        '[aria-label*=\"verification\"]'
      ];
      
      for (const selector of challengeSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 2000 });
          this.logger.warn(`Security challenge detected: ${selector}`);
          return true;
        } catch {
          // Continue checking
        }
      }
      
      // Check page content for challenge keywords
      const content = await this.page.content();
      const challengeKeywords = [
        'captcha',
        'verification',
        'security check',
        'unusual activity',
        'verify your identity'
      ];
      
      for (const keyword of challengeKeywords) {
        if (content.toLowerCase().includes(keyword)) {
          this.logger.warn(`Security challenge keyword detected: ${keyword}`);
          return true;
        }
      }
      
      return false;
      
    } catch (error) {
      this.logger.debug('Error checking for security challenges', error);
      return false;
    }
  }

  /**
   * Navigate to jobs page after login
   */
  public async navigateToJobs(): Promise<boolean> {
    try {
      this.logger.info('Navigating to LinkedIn jobs page');
      
      await this.page.goto('https://www.linkedin.com/jobs/');
      await SecurityUtils.waitForNetworkIdle(this.page);
      
      // Wait for jobs page to load
      await this.page.waitForSelector('.jobs-search-box', { timeout: 15000 });
      
      this.logger.info('Successfully navigated to jobs page');
      return true;
      
    } catch (error) {
      this.logger.error('Failed to navigate to jobs page', error);
      await SecurityUtils.takeScreenshot(this.page, 'jobs-navigation-error');
      return false;
    }
  }

  /**
   * Logout from LinkedIn
   */
  public async logout(): Promise<boolean> {
    try {
      this.logger.info('Logging out from LinkedIn');
      
      // Click on profile menu
      await SecurityUtils.humanLikeClick(this.page, '.global-nav__me');
      await SecurityUtils.randomDelay(1000, 2000);
      
      // Click logout
      await SecurityUtils.humanLikeClick(this.page, 'a[href*=\"logout\"]');
      await SecurityUtils.waitForNetworkIdle(this.page);
      
      this.logger.info('Successfully logged out');
      return true;
      
    } catch (error) {
      this.logger.error('Failed to logout', error);
      return false;
    }
  }

  /**
   * Get current session info
   */
  public async getSessionInfo(): Promise<any> {
    try {
      const cookies = await this.page.context().cookies();
      const url = this.page.url();
      const title = await this.page.title();
      
      return {
        url,
        title,
        cookieCount: cookies.length,
        isLoggedIn: await this.isLoggedIn()
      };
      
    } catch (error) {
      this.logger.error('Failed to get session info', error);
      return null;
    }
  }
}

