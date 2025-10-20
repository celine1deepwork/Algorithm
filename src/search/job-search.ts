import { Page } from '@playwright/test';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { JobListing, SearchFilters, SearchResults } from '../types/job.types';

/**
 * Job search engine for LinkedIn
 */
export class JobSearchEngine {
  private logger = Logger.getInstance();
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Search for jobs with specified filters
   */
  public async searchJobs(filters: SearchFilters): Promise<SearchResults> {
    try {
      this.logger.info('Starting job search', { filters });
      
      // Navigate to jobs page if not already there
      if (!this.page.url().includes('/jobs/')) {
        await this.page.goto('https://www.linkedin.com/jobs/');
        await SecurityUtils.waitForNetworkIdle(this.page);
      }

      // Apply search filters
      await this.applySearchFilters(filters);
      
      // Wait for results to load
      await SecurityUtils.waitForNetworkIdle(this.page);
      await SecurityUtils.randomDelay(2000, 4000);
      
      // Parse job listings
      const jobs = await this.parseJobListings();
      
      // Get pagination info
      const paginationInfo = await this.getPaginationInfo();
      
      const results: SearchResults = {
        jobs,
        totalCount: paginationInfo.totalCount,
        currentPage: paginationInfo.currentPage,
        hasNextPage: paginationInfo.hasNextPage
      };
      
      this.logger.logSearchResults(filters.keywords.join(', '), jobs.length);
      
      return results;
      
    } catch (error) {
      this.logger.error('Job search failed', error);
      await SecurityUtils.takeScreenshot(this.page, 'search-error');
      throw error;
    }
  }

  /**
   * Apply search filters to the job search
   */
  private async applySearchFilters(filters: SearchFilters): Promise<void> {
    try {
      // Search by keywords
      if (filters.keywords.length > 0) {
        const searchQuery = filters.keywords.join(' OR ');
        await this.setSearchKeywords(searchQuery);
      }
      
      // Set location
      if (filters.location) {
        await this.setLocation(filters.location);
      }
      
      // Apply Easy Apply filter
      if (filters.easyApplyOnly) {
        await this.enableEasyApplyFilter();
      }
      
      // Apply experience level filter
      if (filters.experienceLevel.length > 0) {
        await this.setExperienceLevel(filters.experienceLevel);
      }
      
      // Apply job type filter
      if (filters.jobType.length > 0) {
        await this.setJobType(filters.jobType);
      }
      
      // Apply date posted filter
      if (filters.datePosted !== 'any') {
        await this.setDatePosted(filters.datePosted);
      }
      
      // Submit search
      await this.submitSearch();
      
    } catch (error) {
      this.logger.error('Failed to apply search filters', error);
      throw error;
    }
  }

  /**
   * Set search keywords
   */
  private async setSearchKeywords(keywords: string): Promise<void> {
    try {
      const searchBox = '.jobs-search-box__text-input[aria-label*=\"Search by title\"]';
      await this.page.waitForSelector(searchBox, { timeout: 10000 });
      
      await SecurityUtils.humanLikeClick(this.page, searchBox);
      await this.page.fill(searchBox, '');
      await SecurityUtils.humanLikeType(this.page, searchBox, keywords);
      
      this.logger.debug(`Set search keywords: ${keywords}`);
      
    } catch (error) {
      this.logger.error('Failed to set search keywords', error);
      throw error;
    }
  }

  /**
   * Set location filter
   */
  private async setLocation(location: string): Promise<void> {
    try {
      const locationBox = '.jobs-search-box__text-input[aria-label*=\"City\"]';
      await this.page.waitForSelector(locationBox, { timeout: 10000 });
      
      await SecurityUtils.humanLikeClick(this.page, locationBox);
      await this.page.fill(locationBox, '');
      await SecurityUtils.humanLikeType(this.page, locationBox, location);
      
      // Wait for location suggestions and select first one
      await SecurityUtils.randomDelay(1000, 2000);
      
      try {
        await this.page.waitForSelector('.basic-typeahead__triggered-content', { timeout: 3000 });
        await SecurityUtils.humanLikeClick(this.page, '.basic-typeahead__triggered-content li:first-child');
      } catch {
        // If no suggestions, just press Enter
        await this.page.keyboard.press('Enter');
      }
      
      this.logger.debug(`Set location: ${location}`);
      
    } catch (error) {
      this.logger.error('Failed to set location', error);
      throw error;
    }
  }

  /**
   * Enable Easy Apply filter
   */
  private async enableEasyApplyFilter(): Promise<void> {
    try {
      // Look for Easy Apply filter button
      const easyApplySelectors = [
        'button[aria-label*=\"Easy Apply\"]',
        'button[data-test-id=\"easy-apply-filter\"]',
        '.search-reusables__filter-binary-toggle button:has-text(\"Easy Apply\")',
        'button:has-text(\"Easy Apply\")'
      ];
      
      for (const selector of easyApplySelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000 });
          
          // Check if already selected
          const isSelected = await this.page.getAttribute(selector, 'aria-pressed') === 'true' ||
                            await this.page.locator(selector).getAttribute('class')?.includes('selected');
          
          if (!isSelected) {
            await SecurityUtils.humanLikeClick(this.page, selector);
            await SecurityUtils.randomDelay(1000, 2000);
          }
          
          this.logger.debug('Easy Apply filter enabled');
          return;
          
        } catch {
          continue;
        }
      }
      
      // If Easy Apply button not found, try opening filters menu
      try {
        await SecurityUtils.humanLikeClick(this.page, 'button[aria-label*=\"Show all filters\"]');
        await SecurityUtils.randomDelay(1000, 2000);
        
        await SecurityUtils.humanLikeClick(this.page, 'label:has-text(\"Easy Apply\")');
        await SecurityUtils.randomDelay(500, 1000);
        
        // Apply filters
        await SecurityUtils.humanLikeClick(this.page, 'button[data-test-id=\"filter-show-results\"]');
        
        this.logger.debug('Easy Apply filter enabled via filters menu');
        
      } catch (error) {
        this.logger.warn('Could not enable Easy Apply filter', error);
      }
      
    } catch (error) {
      this.logger.error('Failed to enable Easy Apply filter', error);
    }
  }

  /**
   * Set experience level filter
   */
  private async setExperienceLevel(levels: string[]): Promise<void> {
    try {
      // Open filters menu
      await SecurityUtils.humanLikeClick(this.page, 'button[aria-label*=\"Show all filters\"]');
      await SecurityUtils.randomDelay(1000, 2000);
      
      // Select experience levels
      for (const level of levels) {
        const levelMapping: { [key: string]: string } = {
          'internship': 'Internship',
          'entry': 'Entry level',
          'associate': 'Associate',
          'mid-senior': 'Mid-Senior level',
          'director': 'Director',
          'executive': 'Executive'
        };
        
        const displayLevel = levelMapping[level] || level;
        
        try {
          await SecurityUtils.humanLikeClick(this.page, `label:has-text(\"${displayLevel}\")`);
          await SecurityUtils.randomDelay(300, 700);
        } catch (error) {
          this.logger.warn(`Could not select experience level: ${displayLevel}`, error);
        }
      }
      
      // Apply filters
      await SecurityUtils.humanLikeClick(this.page, 'button[data-test-id=\"filter-show-results\"]');
      
      this.logger.debug(`Set experience levels: ${levels.join(', ')}`);
      
    } catch (error) {
      this.logger.error('Failed to set experience level', error);
    }
  }

  /**
   * Set job type filter
   */
  private async setJobType(types: string[]): Promise<void> {
    try {
      // Open filters menu if not already open
      try {
        await SecurityUtils.humanLikeClick(this.page, 'button[aria-label*=\"Show all filters\"]');
        await SecurityUtils.randomDelay(1000, 2000);
      } catch {
        // Filters menu might already be open
      }
      
      // Select job types
      for (const type of types) {
        const typeMapping: { [key: string]: string } = {
          'full-time': 'Full-time',
          'part-time': 'Part-time',
          'contract': 'Contract',
          'temporary': 'Temporary',
          'volunteer': 'Volunteer',
          'internship': 'Internship'
        };
        
        const displayType = typeMapping[type] || type;
        
        try {
          await SecurityUtils.humanLikeClick(this.page, `label:has-text(\"${displayType}\")`);
          await SecurityUtils.randomDelay(300, 700);
        } catch (error) {
          this.logger.warn(`Could not select job type: ${displayType}`, error);
        }
      }
      
      // Apply filters
      await SecurityUtils.humanLikeClick(this.page, 'button[data-test-id=\"filter-show-results\"]');
      
      this.logger.debug(`Set job types: ${types.join(', ')}`);
      
    } catch (error) {
      this.logger.error('Failed to set job type', error);
    }
  }

  /**
   * Set date posted filter
   */
  private async setDatePosted(datePosted: string): Promise<void> {
    try {
      // Open filters menu if not already open
      try {
        await SecurityUtils.humanLikeClick(this.page, 'button[aria-label*=\"Show all filters\"]');
        await SecurityUtils.randomDelay(1000, 2000);
      } catch {
        // Filters menu might already be open
      }
      
      const dateMapping: { [key: string]: string } = {
        'past-24h': 'Past 24 hours',
        'past-week': 'Past week',
        'past-month': 'Past month'
      };
      
      const displayDate = dateMapping[datePosted] || datePosted;
      
      try {
        await SecurityUtils.humanLikeClick(this.page, `label:has-text(\"${displayDate}\")`);
        await SecurityUtils.randomDelay(500, 1000);
        
        // Apply filters
        await SecurityUtils.humanLikeClick(this.page, 'button[data-test-id=\"filter-show-results\"]');
        
        this.logger.debug(`Set date posted: ${displayDate}`);
        
      } catch (error) {
        this.logger.warn(`Could not select date posted: ${displayDate}`, error);
      }
      
    } catch (error) {
      this.logger.error('Failed to set date posted', error);
    }
  }

  /**
   * Submit search
   */
  private async submitSearch(): Promise<void> {
    try {
      // Try to find and click search button
      const searchButton = 'button[aria-label*=\"Search\"]';
      
      try {
        await this.page.waitForSelector(searchButton, { timeout: 3000 });
        await SecurityUtils.humanLikeClick(this.page, searchButton);
      } catch {
        // If search button not found, press Enter in search box
        await this.page.keyboard.press('Enter');
      }
      
      await SecurityUtils.waitForNetworkIdle(this.page);
      
    } catch (error) {
      this.logger.error('Failed to submit search', error);
      throw error;
    }
  }

  /**
   * Parse job listings from search results
   */
  private async parseJobListings(): Promise<JobListing[]> {
    try {
      const jobs: JobListing[] = [];
      
      // Wait for job cards to load
      await this.page.waitForSelector('.job-search-card', { timeout: 10000 });
      
      const jobCards = await this.page.locator('.job-search-card').all();
      
      for (let i = 0; i < jobCards.length; i++) {
        try {
          const card = jobCards[i];
          
          const job: JobListing = {
            id: await card.getAttribute('data-entity-urn') || `job-${i}`,
            title: await card.locator('.base-search-card__title').textContent() || '',
            company: await card.locator('.base-search-card__subtitle').textContent() || '',
            location: await card.locator('.job-search-card__location').textContent() || '',
            description: await card.locator('.base-search-card__metadata').textContent() || '',
            url: await card.locator('.base-card__full-link').getAttribute('href') || '',
            postedDate: await card.locator('.job-search-card__listdate').textContent() || '',
            isEasyApply: await card.locator('.job-search-card__easy-apply-button').count() > 0,
            experienceLevel: '',
            jobType: '',
            salary: await card.locator('.job-search-card__salary-info').textContent() || undefined
          };
          
          // Clean up text content
          job.title = job.title.trim();
          job.company = job.company.trim();
          job.location = job.location.trim();
          job.description = job.description.trim();
          job.postedDate = job.postedDate.trim();
          
          // Make URL absolute
          if (job.url && !job.url.startsWith('http')) {
            job.url = `https://www.linkedin.com${job.url}`;
          }
          
          jobs.push(job);
          
        } catch (error) {
          this.logger.warn(`Failed to parse job card ${i}`, error);
        }
      }
      
      this.logger.debug(`Parsed ${jobs.length} job listings`);
      return jobs;
      
    } catch (error) {
      this.logger.error('Failed to parse job listings', error);
      return [];
    }
  }

  /**
   * Get pagination information
   */
  private async getPaginationInfo(): Promise<{ totalCount: number; currentPage: number; hasNextPage: boolean }> {
    try {
      let totalCount = 0;
      let currentPage = 1;
      let hasNextPage = false;
      
      // Try to get total count from results header
      try {
        const resultsText = await this.page.locator('.results-context-header__job-count').textContent();
        if (resultsText) {
          const match = resultsText.match(/([\\d,]+)/);
          if (match) {
            totalCount = parseInt(match[1].replace(/,/g, ''));
          }
        }
      } catch {
        // Fallback: count visible job cards
        totalCount = await this.page.locator('.job-search-card').count();
      }
      
      // Check for next page button
      try {
        const nextButton = this.page.locator('button[aria-label*=\"Next\"]');
        hasNextPage = await nextButton.isEnabled();
      } catch {
        hasNextPage = false;
      }
      
      // Try to get current page number
      try {
        const pageInfo = await this.page.locator('.artdeco-pagination__indicator--number.selected').textContent();
        if (pageInfo) {
          currentPage = parseInt(pageInfo.trim());
        }
      } catch {
        // Default to page 1
      }
      
      return { totalCount, currentPage, hasNextPage };
      
    } catch (error) {
      this.logger.error('Failed to get pagination info', error);
      return { totalCount: 0, currentPage: 1, hasNextPage: false };
    }
  }

  /**
   * Navigate to next page of results
   */
  public async goToNextPage(): Promise<boolean> {
    try {
      const nextButton = 'button[aria-label*=\"Next\"]';
      
      await this.page.waitForSelector(nextButton, { timeout: 5000 });
      
      if (await this.page.locator(nextButton).isEnabled()) {
        await SecurityUtils.humanLikeClick(this.page, nextButton);
        await SecurityUtils.waitForNetworkIdle(this.page);
        await SecurityUtils.randomDelay(2000, 4000);
        
        this.logger.debug('Navigated to next page');
        return true;
      }
      
      return false;
      
    } catch (error) {
      this.logger.error('Failed to navigate to next page', error);
      return false;
    }
  }
}

