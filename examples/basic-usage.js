/**
 * Basic usage example for the Job Application Automation system
 * 
 * This example shows how to use the automation programmatically
 * instead of through the CLI interface.
 */

const { JobBot } = require('../dist/orchestrator/job-bot');
const { ConfigManager } = require('../dist/config/config');
const { Logger } = require('../dist/utils/logger');

async function basicExample() {
  const logger = Logger.getInstance();
  
  try {
    console.log('🤖 Starting Basic Job Automation Example\n');
    
    // 1. Configure the system (optional - can also use .env file)
    const config = ConfigManager.getInstance();
    config.updateConfig({
      jobSearch: {
        keywords: ['Test Automation', 'QA Engineer'],
        location: 'United States',
        maxApplicationsPerRun: 3,
        easyApplyOnly: true,
        experienceLevel: ['entry', 'associate'],
        jobType: ['full-time']
      },
      browser: {
        headless: false, // Set to true for background operation
        browser: 'chromium'
      },
      safety: {
        dryRun: true, // Set to false for actual applications
        enableScreenshots: true
      }
    });
    
    // 2. Create and initialize the bot
    const bot = new JobBot();
    const initSuccess = await bot.initialize();
    
    if (!initSuccess) {
      throw new Error('Failed to initialize bot');
    }
    
    // 3. Run the automation
    console.log('🚀 Running automation...\n');
    await bot.run();
    
    // 4. Get final status
    const status = bot.getStatus();
    console.log('📊 Final Status:', status);
    
    console.log('\n✅ Example completed successfully!');
    
  } catch (error) {
    logger.error('Example failed', error);
    console.error('❌ Example failed:', error.message);
  }
}

// Run the example
if (require.main === module) {
  basicExample();
}

module.exports = { basicExample };

