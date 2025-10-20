/**
 * Custom configuration example
 * 
 * This example shows how to create custom configurations
 * for different job search scenarios.
 */

const { JobBot } = require('../dist/orchestrator/job-bot');
const { ConfigManager } = require('../dist/config/config');

// Example 1: Entry-level QA positions
async function entryLevelQASearch() {
  console.log('🎯 Searching for Entry-Level QA Positions\n');
  
  const config = ConfigManager.getInstance();
  config.updateConfig({
    jobSearch: {
      keywords: [
        'Junior QA Engineer',
        'Entry Level Test Automation',
        'QA Tester',
        'Software Tester'
      ],
      location: 'United States',
      experienceLevel: ['internship', 'entry'],
      jobType: ['full-time', 'internship'],
      maxApplicationsPerRun: 5,
      easyApplyOnly: true
    },
    application: {
      skipCoverLetter: false, // Include cover letter for entry-level
      applicationDelayMin: 8000, // Longer delays for careful application
      applicationDelayMax: 20000
    }
  });
  
  const bot = new JobBot();
  await bot.initialize();
  await bot.dryRun(); // Test run first
}

// Example 2: Senior automation engineer positions
async function seniorAutomationSearch() {
  console.log('🚀 Searching for Senior Automation Engineer Positions\n');
  
  const config = ConfigManager.getInstance();
  config.updateConfig({
    jobSearch: {
      keywords: [
        'Senior Test Automation Engineer',
        'Lead QA Engineer',
        'Automation Architect',
        'SDET'
      ],
      location: 'United States',
      experienceLevel: ['mid-senior', 'director'],
      jobType: ['full-time'],
      maxApplicationsPerRun: 8,
      easyApplyOnly: true
    },
    application: {
      skipCoverLetter: false,
      applicationDelayMin: 5000,
      applicationDelayMax: 12000
    }
  });
  
  const bot = new JobBot();
  await bot.initialize();
  await bot.run();
}

// Example 3: Contract/Remote positions
async function contractRemoteSearch() {
  console.log('💼 Searching for Contract/Remote Positions\n');
  
  const config = ConfigManager.getInstance();
  config.updateConfig({
    jobSearch: {
      keywords: [
        'Remote Test Automation',
        'Contract QA Engineer',
        'Freelance Automation',
        'Remote SDET'
      ],
      location: 'United States',
      experienceLevel: ['associate', 'mid-senior'],
      jobType: ['contract', 'temporary'],
      maxApplicationsPerRun: 10,
      easyApplyOnly: true
    },
    application: {
      skipCoverLetter: true, // Skip for contract positions
      applicationDelayMin: 3000,
      applicationDelayMax: 8000
    }
  });
  
  const bot = new JobBot();
  await bot.initialize();
  await bot.run();
}

// Example 4: Multiple location search
async function multiLocationSearch() {
  console.log('🌍 Searching Across Multiple Locations\n');
  
  const locations = [
    'San Francisco, CA',
    'New York, NY',
    'Austin, TX',
    'Seattle, WA',
    'Remote'
  ];
  
  for (const location of locations) {
    console.log(`🔍 Searching in: ${location}`);
    
    const config = ConfigManager.getInstance();
    config.updateConfig({
      jobSearch: {
        keywords: ['Test Automation Engineer', 'QA Automation'],
        location: location,
        experienceLevel: ['associate', 'mid-senior'],
        jobType: ['full-time'],
        maxApplicationsPerRun: 3, // Fewer per location
        easyApplyOnly: true
      }
    });
    
    const bot = new JobBot();
    await bot.initialize();
    await bot.run();
    await bot.cleanup();
    
    // Delay between location searches
    await new Promise(resolve => setTimeout(resolve, 60000)); // 1 minute
  }
}

// Example 5: Custom form filling configuration
async function customFormFillingExample() {
  console.log('📝 Custom Form Filling Configuration\n');
  
  // This example shows how you might extend the form filler
  // with custom field mappings (would require code modification)
  
  const config = ConfigManager.getInstance();
  config.updateConfig({
    jobSearch: {
      keywords: ['Test Automation Engineer'],
      location: 'United States',
      maxApplicationsPerRun: 2,
      easyApplyOnly: true
    },
    application: {
      cvFilePath: './assets/senior-resume.pdf', // Different CV for senior roles
      skipCoverLetter: false,
      applicationDelayMin: 10000, // Longer delays for careful form filling
      applicationDelayMax: 25000
    },
    safety: {
      dryRun: true, // Always test custom configurations first
      enableScreenshots: true,
      screenshotPath: './logs/custom-screenshots'
    }
  });
  
  const bot = new JobBot();
  await bot.initialize();
  await bot.dryRun();
}

// Example 6: Batch processing with different configurations
async function batchProcessingExample() {
  console.log('⚡ Batch Processing with Different Configurations\n');
  
  const configurations = [
    {
      name: 'Junior Positions',
      config: {
        jobSearch: {
          keywords: ['Junior QA', 'Entry Level Test'],
          experienceLevel: ['entry'],
          maxApplicationsPerRun: 3
        }
      }
    },
    {
      name: 'Mid-Level Positions',
      config: {
        jobSearch: {
          keywords: ['QA Engineer', 'Test Automation Engineer'],
          experienceLevel: ['associate', 'mid-senior'],
          maxApplicationsPerRun: 5
        }
      }
    },
    {
      name: 'Contract Positions',
      config: {
        jobSearch: {
          keywords: ['Contract QA', 'Freelance Test'],
          jobType: ['contract'],
          maxApplicationsPerRun: 4
        }
      }
    }
  ];
  
  for (const { name, config: searchConfig } of configurations) {
    console.log(`🎯 Processing: ${name}`);
    
    const config = ConfigManager.getInstance();
    config.updateConfig(searchConfig);
    
    const bot = new JobBot();
    await bot.initialize();
    await bot.run();
    await bot.cleanup();
    
    // Delay between batches
    await new Promise(resolve => setTimeout(resolve, 120000)); // 2 minutes
  }
}

// Export examples for use
module.exports = {
  entryLevelQASearch,
  seniorAutomationSearch,
  contractRemoteSearch,
  multiLocationSearch,
  customFormFillingExample,
  batchProcessingExample
};

// Run specific example if called directly
if (require.main === module) {
  const exampleName = process.argv[2];
  
  switch (exampleName) {
    case 'entry':
      entryLevelQASearch();
      break;
    case 'senior':
      seniorAutomationSearch();
      break;
    case 'contract':
      contractRemoteSearch();
      break;
    case 'multi-location':
      multiLocationSearch();
      break;
    case 'custom-forms':
      customFormFillingExample();
      break;
    case 'batch':
      batchProcessingExample();
      break;
    default:
      console.log('Available examples:');
      console.log('  node custom-config.js entry');
      console.log('  node custom-config.js senior');
      console.log('  node custom-config.js contract');
      console.log('  node custom-config.js multi-location');
      console.log('  node custom-config.js custom-forms');
      console.log('  node custom-config.js batch');
  }
}

