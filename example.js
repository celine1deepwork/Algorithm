#!/usr/bin/env node

/**
 * Example usage script for LinkedIn Job Automation
 * 
 * This script demonstrates different ways to use the automation system
 * with various configurations and scenarios.
 */

const { LinkedInAutomation } = require('./src/linkedin');
const { config } = require('./src/config');

/**
 * Example 1: Basic automation run
 */
async function basicExample() {
  console.log('🎯 Example 1: Basic Automation Run\n');
  
  // Override some config for this example
  process.env.DRY_RUN = 'true';
  process.env.MAX_APPLICATIONS_PER_RUN = '3';
  process.env.HEADLESS = 'false';
  
  const automation = new LinkedInAutomation();
  await automation.run();
}

/**
 * Example 2: Entry-level focused search
 */
async function entryLevelExample() {
  console.log('🎯 Example 2: Entry-Level Focused Search\n');
  
  // Configure for entry-level positions
  process.env.JOB_TITLE = 'Junior Automation Engineer';
  process.env.EXPERIENCE_LEVELS = 'entry';
  process.env.MAX_APPLICATIONS_PER_RUN = '5';
  process.env.DRY_RUN = 'true';
  
  const automation = new LinkedInAutomation();
  await automation.run();
}

/**
 * Example 3: Headless automation (background)
 */
async function headlessExample() {
  console.log('🎯 Example 3: Headless Automation\n');
  
  // Run in background
  process.env.HEADLESS = 'true';
  process.env.MAX_APPLICATIONS_PER_RUN = '2';
  process.env.DRY_RUN = 'true';
  
  const automation = new LinkedInAutomation();
  await automation.run();
}

/**
 * Example 4: Custom work authorization responses
 */
async function workAuthExample() {
  console.log('🎯 Example 4: Work Authorization Response Test\n');
  
  const automation = new LinkedInAutomation();
  
  // Test different work authorization questions
  const testQuestions = [
    'Are you authorized to work in the United States?',
    'Do you require visa sponsorship for employment?',
    'Are you a U.S. citizen or permanent resident?',
    'Will you require sponsorship for employment visa status?',
    'Do you have permanent work authorization in the United States?'
  ];
  
  console.log('Testing work authorization responses:\n');
  
  testQuestions.forEach((question, index) => {
    const response = automation.getWorkAuthResponse(question.toLowerCase());
    console.log(`${index + 1}. Q: ${question}`);
    console.log(`   A: ${response}\n`);
  });
}

/**
 * Example 5: Form field value testing
 */
async function formFieldExample() {
  console.log('🎯 Example 5: Form Field Value Testing\n');
  
  const automation = new LinkedInAutomation();
  
  // Test different form field types
  const testFields = [
    { label: 'Phone number', type: 'text' },
    { label: 'LinkedIn profile URL', type: 'text' },
    { label: 'Portfolio website', type: 'text' },
    { label: 'Expected salary', type: 'text' },
    { label: 'When can you start?', type: 'text' },
    { label: 'Why are you interested in this position?', type: 'textarea' },
    { label: 'Years of experience', type: 'select' }
  ];
  
  console.log('Testing form field responses:\n');
  
  testFields.forEach((field, index) => {
    const value = automation.getFieldValue(field.label, field.type);
    console.log(`${index + 1}. Field: ${field.label} (${field.type})`);
    console.log(`   Value: ${value || 'No automatic value'}\n`);
  });
}

/**
 * Example 6: Configuration validation
 */
async function configValidationExample() {
  console.log('🎯 Example 6: Configuration Validation\n');
  
  const { validateConfig } = require('./src/config');
  
  const validation = validateConfig();
  
  console.log('Configuration Validation Results:');
  console.log(`Valid: ${validation.isValid ? '✅' : '❌'}`);
  
  if (validation.errors.length > 0) {
    console.log('\nErrors:');
    validation.errors.forEach(error => console.log(`  ❌ ${error}`));
  }
  
  if (validation.warnings.length > 0) {
    console.log('\nWarnings:');
    validation.warnings.forEach(warning => console.log(`  ⚠️  ${warning}`));
  }
  
  console.log('\nCurrent Configuration:');
  console.log(`  Job Title: ${config.jobSearch.title}`);
  console.log(`  Location: ${config.jobSearch.location}`);
  console.log(`  Experience Levels: ${config.jobSearch.experienceLevels.join(', ')}`);
  console.log(`  Max Applications: ${config.jobSearch.maxApplicationsPerRun}`);
  console.log(`  Dry Run: ${config.safety.dryRun}`);
  console.log(`  Headless: ${config.browser.headless}`);
}

/**
 * Example 7: Browser testing
 */
async function browserTestExample() {
  console.log('🎯 Example 7: Browser Testing\n');
  
  const { BrowserManager } = require('./src/browser');
  
  const browser = new BrowserManager();
  
  try {
    console.log('Launching browser...');
    const launched = await browser.launch();
    
    if (launched) {
      console.log('✅ Browser launched successfully');
      
      console.log('Testing navigation...');
      const navigated = await browser.navigateTo('https://www.linkedin.com');
      
      if (navigated) {
        console.log('✅ Navigation successful');
        
        // Take a screenshot
        await browser.takeScreenshot('browser-test');
        console.log('✅ Screenshot taken');
        
        // Test element detection
        const loginExists = await browser.elementExists('a[href*="/login"]');
        console.log(`Login link exists: ${loginExists ? '✅' : '❌'}`);
        
      } else {
        console.log('❌ Navigation failed');
      }
      
    } else {
      console.log('❌ Browser launch failed');
    }
    
  } catch (error) {
    console.error('Browser test failed:', error.message);
  } finally {
    await browser.close();
    console.log('Browser closed');
  }
}

/**
 * Main function to run examples
 */
async function main() {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║           🎯 LinkedIn Automation Examples                    ║
║                                                              ║
║              Choose an example to run                        ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
`);

  const args = process.argv.slice(2);
  const example = args[0];

  switch (example) {
    case '1':
    case 'basic':
      await basicExample();
      break;
      
    case '2':
    case 'entry':
      await entryLevelExample();
      break;
      
    case '3':
    case 'headless':
      await headlessExample();
      break;
      
    case '4':
    case 'workauth':
      await workAuthExample();
      break;
      
    case '5':
    case 'forms':
      await formFieldExample();
      break;
      
    case '6':
    case 'config':
      await configValidationExample();
      break;
      
    case '7':
    case 'browser':
      await browserTestExample();
      break;
      
    default:
      console.log('Available examples:');
      console.log('  node example.js 1     - Basic automation run');
      console.log('  node example.js 2     - Entry-level focused search');
      console.log('  node example.js 3     - Headless automation');
      console.log('  node example.js 4     - Work authorization testing');
      console.log('  node example.js 5     - Form field testing');
      console.log('  node example.js 6     - Configuration validation');
      console.log('  node example.js 7     - Browser testing');
      console.log('');
      console.log('Or use keywords:');
      console.log('  node example.js basic');
      console.log('  node example.js entry');
      console.log('  node example.js headless');
      console.log('  node example.js workauth');
      console.log('  node example.js forms');
      console.log('  node example.js config');
      console.log('  node example.js browser');
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('Example failed:', error.message);
    process.exit(1);
  });
}

module.exports = {
  basicExample,
  entryLevelExample,
  headlessExample,
  workAuthExample,
  formFieldExample,
  configValidationExample,
  browserTestExample
};

