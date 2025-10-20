#!/usr/bin/env node

import { JobBotCommander } from './cli/commander';
import { Logger } from './utils/logger';

/**
 * Main entry point for the job automation system
 */
async function main(): Promise<void> {
  const logger = Logger.getInstance();
  
  try {
    // Display banner
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║           🤖 Job Application Automation System               ║
║                                                              ║
║              Powered by Playwright & TypeScript             ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
`);

    // Initialize CLI commander
    const commander = new JobBotCommander();
    
    // Execute command
    await commander.execute(process.argv);
    
  } catch (error) {
    logger.error('Application failed', error);
    
    if (error instanceof Error) {
      console.error(`\\n❌ Error: ${error.message}`);
      
      // Show help for command errors
      if (error.message.includes('command') || error.message.includes('argument')) {
        console.log('\\n💡 Use --help for usage information');
      }
    } else {
      console.error('\\n❌ An unexpected error occurred');
    }
    
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  const logger = Logger.getInstance();
  logger.error('Unhandled Promise Rejection', { reason, promise });
  console.error('\\n❌ Unhandled Promise Rejection:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  const logger = Logger.getInstance();
  logger.error('Uncaught Exception', error);
  console.error('\\n❌ Uncaught Exception:', error.message);
  process.exit(1);
});

// Run main function
if (require.main === module) {
  main();
}

export { main };

