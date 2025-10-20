import { Page } from '@playwright/test';
import { Logger } from './logger';

/**
 * Security utilities for avoiding detection and maintaining stealth
 */
export class SecurityUtils {
  private static logger = Logger.getInstance();

  /**
   * Add random delays to mimic human behavior
   */
  public static async randomDelay(min: number = 1000, max: number = 3000): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    this.logger.debug(`Adding random delay: ${delay}ms`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Simulate human-like mouse movements
   */
  public static async humanLikeClick(page: Page, selector: string): Promise<void> {
    try {
      const element = await page.locator(selector);
      
      // Wait for element to be visible
      await element.waitFor({ state: 'visible' });
      
      // Get element bounding box
      const box = await element.boundingBox();
      if (!box) {
        throw new Error(`Element ${selector} not found or not visible`);
      }

      // Calculate random click position within element
      const x = box.x + Math.random() * box.width;
      const y = box.y + Math.random() * box.height;

      // Move mouse to position with some randomness
      await page.mouse.move(x + Math.random() * 5 - 2.5, y + Math.random() * 5 - 2.5);
      await this.randomDelay(100, 300);
      
      // Click
      await page.mouse.click(x, y);
      await this.randomDelay(200, 500);
      
    } catch (error) {
      this.logger.error(`Failed to perform human-like click on ${selector}`, error);
      // Fallback to regular click
      await page.click(selector);
    }
  }

  /**
   * Type text with human-like delays
   */
  public static async humanLikeType(page: Page, selector: string, text: string): Promise<void> {
    try {
      await page.click(selector);
      await this.randomDelay(200, 500);
      
      // Clear existing text
      await page.fill(selector, '');
      await this.randomDelay(100, 300);
      
      // Type character by character with random delays
      for (const char of text) {
        await page.type(selector, char, { delay: Math.random() * 100 + 50 });
      }
      
      await this.randomDelay(200, 500);
    } catch (error) {
      this.logger.error(`Failed to type text in ${selector}`, error);
      // Fallback to regular fill
      await page.fill(selector, text);
    }
  }

  /**
   * Scroll page naturally
   */
  public static async naturalScroll(page: Page, direction: 'up' | 'down' = 'down', distance: number = 300): Promise<void> {
    const scrollDistance = direction === 'down' ? distance : -distance;
    
    // Scroll in small increments to mimic natural scrolling
    const increments = 5;
    const incrementSize = scrollDistance / increments;
    
    for (let i = 0; i < increments; i++) {
      await page.mouse.wheel(0, incrementSize);
      await this.randomDelay(50, 150);
    }
    
    await this.randomDelay(500, 1000);
  }

  /**
   * Add stealth configurations to page
   */
  public static async addStealthConfig(page: Page): Promise<void> {
    try {
      // Override navigator properties to avoid detection
      await page.addInitScript(() => {
        // Override the navigator.webdriver property
        Object.defineProperty(navigator, 'webdriver', {
          get: () => undefined,
        });

        // Override the navigator.plugins property
        Object.defineProperty(navigator, 'plugins', {
          get: () => [1, 2, 3, 4, 5],
        });

        // Override the navigator.languages property
        Object.defineProperty(navigator, 'languages', {
          get: () => ['en-US', 'en'],
        });

        // Override the screen properties
        Object.defineProperty(screen, 'colorDepth', {
          get: () => 24,
        });

        // Remove automation indicators
        delete (window as any).cdc_adoQpoasnfa76pfcZLmcfl_Array;
        delete (window as any).cdc_adoQpoasnfa76pfcZLmcfl_Promise;
        delete (window as any).cdc_adoQpoasnfa76pfcZLmcfl_Symbol;
      });

      this.logger.debug('Stealth configuration applied to page');
    } catch (error) {
      this.logger.warn('Failed to apply stealth configuration', error);
    }
  }

  /**
   * Check if we're being detected as a bot
   */
  public static async checkForDetection(page: Page): Promise<boolean> {
    try {
      // Check for common bot detection indicators
      const indicators = [
        'captcha',
        'robot',
        'automation',
        'suspicious',
        'blocked',
        'verification'
      ];

      const pageContent = await page.content();
      const pageTitle = await page.title();
      const url = page.url();

      for (const indicator of indicators) {
        if (pageContent.toLowerCase().includes(indicator) || 
            pageTitle.toLowerCase().includes(indicator) ||
            url.toLowerCase().includes(indicator)) {
          this.logger.warn(`Potential bot detection: ${indicator} found`);
          return true;
        }
      }

      return false;
    } catch (error) {
      this.logger.error('Error checking for bot detection', error);
      return false;
    }
  }

  /**
   * Take screenshot for debugging
   */
  public static async takeScreenshot(page: Page, name: string, path: string = './logs/screenshots'): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${name}-${timestamp}.png`;
      const fullPath = `${path}/${filename}`;
      
      await page.screenshot({ 
        path: fullPath, 
        fullPage: true 
      });
      
      this.logger.debug(`Screenshot saved: ${fullPath}`);
      return fullPath;
    } catch (error) {
      this.logger.error('Failed to take screenshot', error);
      return '';
    }
  }

  /**
   * Wait for network to be idle
   */
  public static async waitForNetworkIdle(page: Page, timeout: number = 30000): Promise<void> {
    try {
      await page.waitForLoadState('networkidle', { timeout });
    } catch (error) {
      this.logger.warn('Network idle timeout reached', error);
    }
  }

  /**
   * Simulate reading time based on content length
   */
  public static async simulateReadingTime(contentLength: number): Promise<void> {
    // Assume average reading speed of 200 words per minute
    // Average word length is 5 characters
    const words = contentLength / 5;
    const readingTimeMs = (words / 200) * 60 * 1000;
    
    // Add some randomness and cap the reading time
    const minTime = Math.min(readingTimeMs * 0.5, 2000);
    const maxTime = Math.min(readingTimeMs * 1.5, 10000);
    
    await this.randomDelay(minTime, maxTime);
  }
}

