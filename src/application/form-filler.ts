import { Page } from '@playwright/test';
import { Logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { ApplicationConfig } from '../types/config.types';

/**
 * Form filling automation for job applications
 */
export class FormFiller {
  private logger = Logger.getInstance();
  private page: Page;
  private config: ApplicationConfig;

  // Common form field mappings
  private fieldMappings: { [key: string]: string } = {
    // Personal Information
    'firstName': 'John',
    'first_name': 'John',
    'fname': 'John',
    'lastName': 'Doe',
    'last_name': 'Doe',
    'lname': 'Doe',
    'fullName': 'John Doe',
    'full_name': 'John Doe',
    'name': 'John Doe',
    
    // Contact Information
    'email': 'john.doe@example.com',
    'emailAddress': 'john.doe@example.com',
    'email_address': 'john.doe@example.com',
    'phone': '+1-555-0123',
    'phoneNumber': '+1-555-0123',
    'phone_number': '+1-555-0123',
    'mobile': '+1-555-0123',
    
    // Location
    'city': 'New York',
    'state': 'NY',
    'country': 'United States',
    'zipCode': '10001',
    'zip_code': '10001',
    'postalCode': '10001',
    'postal_code': '10001',
    
    // Professional Information
    'currentCompany': 'Tech Solutions Inc.',
    'current_company': 'Tech Solutions Inc.',
    'currentTitle': 'Software Test Engineer',
    'current_title': 'Software Test Engineer',
    'experience': '3',
    'yearsExperience': '3',
    'years_experience': '3',
    'totalExperience': '3',
    
    // Salary and Compensation
    'salary': 'Negotiable',
    'expectedSalary': 'Negotiable',
    'expected_salary': 'Negotiable',
    'salaryExpectation': 'Negotiable',
    'salary_expectation': 'Negotiable',
    'currentSalary': 'Negotiable',
    'current_salary': 'Negotiable',
    
    // Availability
    'availability': '2 weeks',
    'startDate': '2 weeks',
    'start_date': '2 weeks',
    'noticePeriod': '2 weeks',
    'notice_period': '2 weeks',
    
    // Links
    'website': 'https://johndoe.dev',
    'portfolio': 'https://johndoe.dev',
    'linkedin': 'https://linkedin.com/in/johndoe',
    'github': 'https://github.com/johndoe'
  };

  constructor(page: Page, config: ApplicationConfig) {
    this.page = page;
    this.config = config;
  }

  /**
   * Fill all visible form fields in the current step
   */
  public async fillVisibleFields(): Promise<void> {
    try {
      this.logger.debug('Filling visible form fields');
      
      // Fill text inputs
      await this.fillTextInputs();
      
      // Fill textareas
      await this.fillTextAreas();
      
      // Handle dropdowns
      await this.fillDropdowns();
      
      // Handle radio buttons
      await this.handleRadioButtons();
      
      // Handle checkboxes
      await this.handleCheckboxes();
      
      this.logger.debug('Form filling completed');
      
    } catch (error) {
      this.logger.error('Error filling form fields', error);
      throw error;
    }
  }

  /**
   * Fill text input fields
   */
  private async fillTextInputs(): Promise<void> {
    try {
      const textInputs = await this.page.locator('input[type=\"text\"], input[type=\"email\"], input[type=\"tel\"], input[type=\"url\"], input:not([type])').all();
      
      for (const input of textInputs) {
        try {
          // Skip if already filled
          const currentValue = await input.inputValue();
          if (currentValue && currentValue.trim().length > 0) {
            continue;
          }
          
          // Get field identifier
          const fieldInfo = await this.getFieldInfo(input);
          const value = this.getFieldValue(fieldInfo);
          
          if (value) {
            await SecurityUtils.humanLikeType(this.page, input, value);
            this.logger.debug(`Filled text input: ${fieldInfo.identifier} = ${value}`);
          }
          
        } catch (error) {
          this.logger.debug('Error filling text input', error);
          continue;
        }
      }
      
    } catch (error) {
      this.logger.error('Error filling text inputs', error);
    }
  }

  /**
   * Fill textarea fields
   */
  private async fillTextAreas(): Promise<void> {
    try {
      const textAreas = await this.page.locator('textarea').all();
      
      for (const textarea of textAreas) {
        try {
          // Skip if already filled
          const currentValue = await textarea.inputValue();
          if (currentValue && currentValue.trim().length > 0) {
            continue;
          }
          
          const fieldInfo = await this.getFieldInfo(textarea);
          let value = '';
          
          // Handle specific textarea types
          if (fieldInfo.context.includes('cover') || fieldInfo.context.includes('letter')) {
            value = this.generateCoverLetter();
          } else if (fieldInfo.context.includes('summary') || fieldInfo.context.includes('about')) {
            value = this.generateSummary();
          } else if (fieldInfo.context.includes('why') || fieldInfo.context.includes('interest')) {
            value = this.generateInterestStatement();
          } else {
            value = this.getFieldValue(fieldInfo);
          }
          
          if (value) {
            await SecurityUtils.humanLikeType(this.page, textarea, value);
            this.logger.debug(`Filled textarea: ${fieldInfo.identifier}`);
          }
          
        } catch (error) {
          this.logger.debug('Error filling textarea', error);
          continue;
        }
      }
      
    } catch (error) {
      this.logger.error('Error filling textareas', error);
    }
  }

  /**
   * Fill dropdown/select fields
   */
  private async fillDropdowns(): Promise<void> {
    try {
      const dropdowns = await this.page.locator('select').all();
      
      for (const dropdown of dropdowns) {
        try {
          const fieldInfo = await this.getFieldInfo(dropdown);
          const options = await dropdown.locator('option').all();
          
          if (options.length <= 1) continue; // Skip if no real options
          
          let selectedOption = '';
          
          // Try to find appropriate option based on field context
          for (const option of options) {
            const optionText = await option.textContent() || '';
            const optionValue = await option.getAttribute('value') || '';
            
            if (this.isAppropriateOption(fieldInfo.context, optionText, optionValue)) {
              selectedOption = optionValue || optionText;
              break;
            }
          }
          
          // If no specific match, select a reasonable default (usually second option)
          if (!selectedOption && options.length > 1) {
            const secondOption = options[1];
            selectedOption = await secondOption.getAttribute('value') || await secondOption.textContent() || '';
          }
          
          if (selectedOption) {
            await dropdown.selectOption({ label: selectedOption });
            await SecurityUtils.randomDelay(300, 700);
            this.logger.debug(`Selected dropdown option: ${fieldInfo.identifier} = ${selectedOption}`);
          }
          
        } catch (error) {
          this.logger.debug('Error filling dropdown', error);
          continue;
        }
      }
      
    } catch (error) {
      this.logger.error('Error filling dropdowns', error);
    }
  }

  /**
   * Handle radio button groups
   */
  private async handleRadioButtons(): Promise<void> {
    try {
      // Group radio buttons by name
      const radioButtons = await this.page.locator('input[type=\"radio\"]').all();
      const radioGroups: { [key: string]: any[] } = {};
      
      for (const radio of radioButtons) {
        const name = await radio.getAttribute('name') || 'unnamed';
        if (!radioGroups[name]) {
          radioGroups[name] = [];
        }
        radioGroups[name].push(radio);
      }
      
      // Handle each radio group
      for (const [groupName, radios] of Object.entries(radioGroups)) {
        try {
          // Check if any radio in group is already selected
          let hasSelection = false;
          for (const radio of radios) {
            if (await radio.isChecked()) {
              hasSelection = true;
              break;
            }
          }
          
          if (hasSelection) continue;
          
          // Select appropriate radio button
          const selectedRadio = await this.selectAppropriateRadio(radios, groupName);
          if (selectedRadio) {
            await selectedRadio.click();
            await SecurityUtils.randomDelay(300, 700);
            this.logger.debug(`Selected radio button in group: ${groupName}`);
          }
          
        } catch (error) {
          this.logger.debug(`Error handling radio group: ${groupName}`, error);
          continue;
        }
      }
      
    } catch (error) {
      this.logger.error('Error handling radio buttons', error);
    }
  }

  /**
   * Handle checkbox fields
   */
  private async handleCheckboxes(): Promise<void> {
    try {
      const checkboxes = await this.page.locator('input[type=\"checkbox\"]').all();
      
      for (const checkbox of checkboxes) {
        try {
          // Skip if already checked
          if (await checkbox.isChecked()) {
            continue;
          }
          
          const fieldInfo = await this.getFieldInfo(checkbox);
          
          // Check boxes for positive responses
          if (this.shouldCheckBox(fieldInfo.context)) {
            await checkbox.check();
            await SecurityUtils.randomDelay(300, 700);
            this.logger.debug(`Checked checkbox: ${fieldInfo.identifier}`);
          }
          
        } catch (error) {
          this.logger.debug('Error handling checkbox', error);
          continue;
        }
      }
      
    } catch (error) {
      this.logger.error('Error handling checkboxes', error);
    }
  }

  /**
   * Get field information for context
   */
  private async getFieldInfo(element: any): Promise<{ identifier: string; context: string }> {
    try {
      const name = await element.getAttribute('name') || '';
      const id = await element.getAttribute('id') || '';
      const ariaLabel = await element.getAttribute('aria-label') || '';
      const placeholder = await element.getAttribute('placeholder') || '';
      const className = await element.getAttribute('class') || '';
      
      // Try to find associated label
      let labelText = '';
      if (id) {
        try {
          const label = await this.page.locator(`label[for=\"${id}\"]`).textContent();
          labelText = label || '';
        } catch {
          // No associated label
        }
      }
      
      const identifier = name || id || ariaLabel || 'unknown';
      const context = (name + ' ' + id + ' ' + ariaLabel + ' ' + placeholder + ' ' + className + ' ' + labelText).toLowerCase();
      
      return { identifier, context };
      
    } catch (error) {
      return { identifier: 'unknown', context: '' };
    }
  }

  /**
   * Get appropriate value for a field
   */
  private getFieldValue(fieldInfo: { identifier: string; context: string }): string {
    const context = fieldInfo.context.toLowerCase();
    const identifier = fieldInfo.identifier.toLowerCase();
    
    // Check direct mappings first
    if (this.fieldMappings[identifier]) {
      return this.fieldMappings[identifier];
    }
    
    // Check context-based mappings
    for (const [key, value] of Object.entries(this.fieldMappings)) {
      if (context.includes(key.toLowerCase())) {
        return value;
      }
    }
    
    // Context-based value generation
    if (context.includes('salary') || context.includes('compensation') || context.includes('pay')) {
      return 'Negotiable';
    }
    
    if (context.includes('experience') || context.includes('years')) {
      return '3';
    }
    
    if (context.includes('notice') || context.includes('availability') || context.includes('start')) {
      return '2 weeks';
    }
    
    if (context.includes('website') || context.includes('portfolio') || context.includes('url')) {
      return 'https://johndoe.dev';
    }
    
    if (context.includes('linkedin')) {
      return 'https://linkedin.com/in/johndoe';
    }
    
    if (context.includes('github')) {
      return 'https://github.com/johndoe';
    }
    
    if (context.includes('phone') || context.includes('mobile') || context.includes('tel')) {
      return '+1-555-0123';
    }
    
    if (context.includes('email')) {
      return 'john.doe@example.com';
    }
    
    return '';
  }

  /**
   * Check if an option is appropriate for the field context
   */
  private isAppropriateOption(context: string, optionText: string, optionValue: string): boolean {
    const contextLower = context.toLowerCase();
    const optionLower = (optionText + ' ' + optionValue).toLowerCase();
    
    // Experience level mappings
    if (contextLower.includes('experience') || contextLower.includes('level')) {
      if (optionLower.includes('mid') || optionLower.includes('3') || optionLower.includes('associate')) {
        return true;
      }
    }
    
    // Education level
    if (contextLower.includes('education') || contextLower.includes('degree')) {
      if (optionLower.includes('bachelor') || optionLower.includes('bs') || optionLower.includes('ba')) {
        return true;
      }
    }
    
    // Work authorization
    if (contextLower.includes('authorization') || contextLower.includes('eligible') || contextLower.includes('visa')) {
      if (optionLower.includes('yes') || optionLower.includes('authorized') || optionLower.includes('citizen')) {
        return true;
      }
    }
    
    // Location/Country
    if (contextLower.includes('country') || contextLower.includes('location')) {
      if (optionLower.includes('united states') || optionLower.includes('usa') || optionLower.includes('us')) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Select appropriate radio button from a group
   */
  private async selectAppropriateRadio(radios: any[], groupName: string): Promise<any> {
    try {
      const groupContext = groupName.toLowerCase();
      
      for (const radio of radios) {
        const value = await radio.getAttribute('value') || '';
        const id = await radio.getAttribute('id') || '';
        
        // Try to find associated label
        let labelText = '';
        if (id) {
          try {
            const label = await this.page.locator(`label[for=\"${id}\"]`).textContent();
            labelText = label || '';
          } catch {
            // No label
          }
        }
        
        const radioContext = (value + ' ' + labelText).toLowerCase();
        
        // Work authorization questions
        if (groupContext.includes('authorization') || groupContext.includes('eligible') || groupContext.includes('visa')) {
          if (radioContext.includes('yes') || radioContext.includes('authorized') || radioContext.includes('citizen')) {
            return radio;
          }
        }
        
        // Willingness questions
        if (groupContext.includes('willing') || groupContext.includes('relocate') || groupContext.includes('travel')) {
          if (radioContext.includes('yes')) {
            return radio;
          }
        }
        
        // General yes/no questions - default to yes for positive responses
        if (radioContext.includes('yes') && !radioContext.includes('no')) {
          return radio;
        }
      }
      
      // If no specific match, return first radio button
      return radios.length > 0 ? radios[0] : null;
      
    } catch (error) {
      this.logger.debug('Error selecting radio button', error);
      return radios.length > 0 ? radios[0] : null;
    }
  }

  /**
   * Determine if a checkbox should be checked
   */
  private shouldCheckBox(context: string): boolean {
    const contextLower = context.toLowerCase();
    
    // Positive indicators
    const positiveKeywords = [
      'authorize',
      'eligible',
      'willing',
      'agree',
      'consent',
      'accept',
      'confirm',
      'acknowledge'
    ];
    
    // Negative indicators
    const negativeKeywords = [
      'spam',
      'marketing',
      'newsletter',
      'promotional',
      'third party',
      'share information'
    ];
    
    // Check for negative keywords first
    for (const keyword of negativeKeywords) {
      if (contextLower.includes(keyword)) {
        return false;
      }
    }
    
    // Check for positive keywords
    for (const keyword of positiveKeywords) {
      if (contextLower.includes(keyword)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Generate a cover letter
   */
  private generateCoverLetter(): string {
    return `Dear Hiring Manager,

I am writing to express my strong interest in this Test Automation position. With my background in software testing and automation, I am confident I can contribute effectively to your team.

My experience includes:
• Automated testing frameworks (Selenium, Playwright, Cypress)
• Test case design and execution
• API testing and validation
• Continuous integration and deployment
• Bug tracking and quality assurance processes

I am excited about the opportunity to bring my skills to your organization and help ensure the quality of your software products.

Thank you for considering my application.

Best regards`;
  }

  /**
   * Generate a professional summary
   */
  private generateSummary(): string {
    return `Experienced Test Automation Engineer with 3+ years of expertise in designing and implementing automated testing solutions. Proficient in various testing frameworks and tools, with a strong focus on quality assurance and continuous improvement. Passionate about delivering high-quality software products through comprehensive testing strategies.`;
  }

  /**
   * Generate an interest statement
   */
  private generateInterestStatement(): string {
    return `I am particularly interested in this role because it aligns perfectly with my passion for test automation and quality assurance. Your company's commitment to innovation and excellence in software development resonates with my professional values and career goals.`;
  }
}

