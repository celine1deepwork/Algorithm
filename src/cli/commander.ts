import { Command } from 'commander';
import { Logger } from '../utils/logger';
import { ConfigManager } from '../config/config';
import { JobBot } from '../orchestrator/job-bot';
import { ApplicationTracker } from '../tracking/application-tracker';
import * as fs from 'fs';

/**
 * Command-line interface for the job automation system
 */
export class JobBotCommander {
  private program: Command;
  private logger = Logger.getInstance();

  constructor() {
    this.program = new Command();
    this.setupCommands();
  }

  /**
   * Setup CLI commands
   */
  private setupCommands(): void {
    this.program
      .name('job-automation')
      .description('Automated job application system using Playwright')
      .version('1.0.0');

    // Main run command
    this.program
      .command('run')
      .description('Run the job application automation')
      .option('-d, --dry-run', 'Run in dry-run mode (no actual applications)')
      .option('-h, --headless', 'Run browser in headless mode')
      .option('-v, --verbose', 'Enable verbose logging')
      .option('-m, --max-applications <number>', 'Maximum applications per run')
      .action(async (options) => {
        await this.runCommand(options);
      });

    // Configuration commands
    this.program
      .command('config')
      .description('Configuration management')
      .addCommand(this.createConfigSubcommands());

    // Session management commands
    this.program
      .command('session')
      .description('Session management')
      .addCommand(this.createSessionSubcommands());

    // Reporting commands
    this.program
      .command('report')
      .description('Generate reports')
      .addCommand(this.createReportSubcommands());

    // Status command
    this.program
      .command('status')
      .description('Show current status and statistics')
      .action(async () => {
        await this.statusCommand();
      });

    // Setup command
    this.program
      .command('setup')
      .description('Initial setup and configuration')
      .action(async () => {
        await this.setupCommand();
      });
  }

  /**
   * Create configuration subcommands
   */
  private createConfigSubcommands(): Command {
    const configCmd = new Command('config');

    configCmd
      .command('validate')
      .description('Validate current configuration')
      .action(async () => {
        await this.validateConfigCommand();
      });

    configCmd
      .command('show')
      .description('Show current configuration')
      .action(async () => {
        await this.showConfigCommand();
      });

    configCmd
      .command('init')
      .description('Create example configuration file')
      .action(async () => {
        await this.initConfigCommand();
      });

    return configCmd;
  }

  /**
   * Create session subcommands
   */
  private createSessionSubcommands(): Command {
    const sessionCmd = new Command('session');

    sessionCmd
      .command('list')
      .description('List all sessions')
      .action(async () => {
        await this.listSessionsCommand();
      });

    sessionCmd
      .command('show <sessionId>')
      .description('Show session details')
      .action(async (sessionId) => {
        await this.showSessionCommand(sessionId);
      });

    sessionCmd
      .command('clean')
      .description('Clean old session files')
      .option('-a, --age <hours>', 'Maximum age in hours (default: 720)', '720')
      .action(async (options) => {
        await this.cleanSessionsCommand(options);
      });

    return sessionCmd;
  }

  /**
   * Create report subcommands
   */
  private createReportSubcommands(): Command {
    const reportCmd = new Command('report');

    reportCmd
      .command('latest')
      .description('Generate report for latest session')
      .action(async () => {
        await this.latestReportCommand();
      });

    reportCmd
      .command('session <sessionId>')
      .description('Generate report for specific session')
      .action(async (sessionId) => {
        await this.sessionReportCommand(sessionId);
      });

    reportCmd
      .command('overall')
      .description('Generate overall statistics report')
      .action(async () => {
        await this.overallReportCommand();
      });

    reportCmd
      .command('export <sessionId>')
      .description('Export session data to CSV')
      .action(async (sessionId) => {
        await this.exportCommand(sessionId);
      });

    return reportCmd;
  }

  /**
   * Run the main automation command
   */
  private async runCommand(options: any): Promise<void> {
    try {
      console.log('🤖 Starting Job Application Automation\\n');

      // Apply CLI options to config
      this.applyCliOptions(options);

      // Create and initialize bot
      const bot = new JobBot();
      const initSuccess = await bot.initialize();

      if (!initSuccess) {
        console.error('❌ Failed to initialize bot');
        process.exit(1);
      }

      // Setup graceful shutdown
      this.setupGracefulShutdown(bot);

      // Run automation
      if (options.dryRun) {
        console.log('🔍 Running in dry-run mode\\n');
        await bot.dryRun();
      } else {
        console.log('🚀 Running job application automation\\n');
        await bot.run();
      }

      console.log('\\n✅ Automation completed successfully');

    } catch (error) {
      console.error('❌ Automation failed:', error);
      process.exit(1);
    }
  }

  /**
   * Apply CLI options to configuration
   */
  private applyCliOptions(options: any): void {
    const config = ConfigManager.getInstance().getConfig();
    const updates: any = {};

    if (options.headless !== undefined) {
      updates.browser = { ...config.browser, headless: options.headless };
    }

    if (options.verbose) {
      updates.logging = { ...config.logging, level: 'debug' };
    }

    if (options.maxApplications) {
      const maxApps = parseInt(options.maxApplications);
      if (!isNaN(maxApps) && maxApps > 0) {
        updates.jobSearch = { ...config.jobSearch, maxApplicationsPerRun: maxApps };
      }
    }

    if (Object.keys(updates).length > 0) {
      ConfigManager.getInstance().updateConfig(updates);
    }
  }

  /**
   * Setup graceful shutdown
   */
  private setupGracefulShutdown(bot: JobBot): void {
    const shutdown = async (signal: string) => {
      console.log(`\\n⚠️  Received ${signal}, shutting down gracefully...`);
      await bot.emergencyStop();
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  }

  /**
   * Validate configuration command
   */
  private async validateConfigCommand(): Promise<void> {
    try {
      console.log('🔍 Validating configuration...\\n');

      const validation = ConfigManager.getInstance().validateConfig();

      if (validation.isValid) {
        console.log('✅ Configuration is valid');
      } else {
        console.log('❌ Configuration validation failed:\\n');
        validation.errors.forEach(error => {
          console.log(`  • ${error}`);
        });
      }

      if (validation.warnings.length > 0) {
        console.log('\\n⚠️  Warnings:');
        validation.warnings.forEach(warning => {
          console.log(`  • ${warning}`);
        });
      }

    } catch (error) {
      console.error('❌ Failed to validate configuration:', error);
    }
  }

  /**
   * Show configuration command
   */
  private async showConfigCommand(): Promise<void> {
    try {
      const config = ConfigManager.getInstance().getConfig();
      
      console.log('📋 Current Configuration:\\n');
      
      // Mask sensitive information
      const displayConfig = { ...config };
      displayConfig.auth = {
        email: config.auth.email ? '***@***.***' : 'Not set',
        password: config.auth.password ? '********' : 'Not set'
      };

      console.log(JSON.stringify(displayConfig, null, 2));

    } catch (error) {
      console.error('❌ Failed to show configuration:', error);
    }
  }

  /**
   * Initialize configuration command
   */
  private async initConfigCommand(): Promise<void> {
    try {
      console.log('📝 Creating example configuration file...\\n');

      if (fs.existsSync('.env')) {
        console.log('⚠️  .env file already exists');
        return;
      }

      // Copy .env.example to .env
      if (fs.existsSync('.env.example')) {
        fs.copyFileSync('.env.example', '.env');
        console.log('✅ Created .env file from .env.example');
        console.log('\\n📝 Please edit .env file and add your credentials');
      } else {
        console.log('❌ .env.example file not found');
      }

    } catch (error) {
      console.error('❌ Failed to initialize configuration:', error);
    }
  }

  /**
   * Status command
   */
  private async statusCommand(): Promise<void> {
    try {
      console.log('📊 Job Automation Status\\n');

      // Configuration status
      const validation = ConfigManager.getInstance().validateConfig();
      console.log(`Configuration: ${validation.isValid ? '✅ Valid' : '❌ Invalid'}`);

      // Overall statistics
      const tracker = new ApplicationTracker();
      const stats = tracker.getOverallStats();

      if (stats) {
        console.log('\\n📈 Overall Statistics:');
        console.log(`  Total Sessions: ${stats.totalSessions}`);
        console.log(`  Total Applications: ${stats.totalApplications}`);
        console.log(`  Success Rate: ${stats.successRate}%`);
        console.log(`  Average per Session: ${stats.averageApplicationsPerSession}`);
      }

      // Latest session
      const latestSession = tracker.getLatestSession();
      if (latestSession) {
        console.log('\\n🕒 Latest Session:');
        console.log(`  Session ID: ${latestSession.sessionId}`);
        console.log(`  Start Time: ${new Date(latestSession.startTime).toLocaleString()}`);
        console.log(`  Applications: ${latestSession.totalApplications}`);
        console.log(`  Successful: ${latestSession.successfulApplications}`);
      }

    } catch (error) {
      console.error('❌ Failed to get status:', error);
    }
  }

  /**
   * Setup command
   */
  private async setupCommand(): Promise<void> {
    try {
      console.log('🛠️  Job Automation Setup\\n');

      // Check if .env exists
      if (!fs.existsSync('.env')) {
        console.log('📝 Creating configuration file...');
        await this.initConfigCommand();
      }

      // Validate configuration
      console.log('\\n🔍 Validating configuration...');
      await this.validateConfigCommand();

      // Install browsers
      console.log('\\n🌐 Installing browsers...');
      console.log('Run: npm run install-browsers');

      console.log('\\n✅ Setup completed!');
      console.log('\\n📝 Next steps:');
      console.log('  1. Edit .env file with your credentials');
      console.log('  2. Add your CV file to the specified path');
      console.log('  3. Run: npm run install-browsers');
      console.log('  4. Test with: npm run dev -- run --dry-run');

    } catch (error) {
      console.error('❌ Setup failed:', error);
    }
  }

  /**
   * List sessions command
   */
  private async listSessionsCommand(): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const sessions = tracker.listSessions();

      console.log('📋 Application Sessions\\n');

      if (sessions.length === 0) {
        console.log('No sessions found');
        return;
      }

      sessions.forEach(sessionId => {
        const session = tracker.loadSession(sessionId);
        if (session) {
          const duration = session.endTime 
            ? new Date(session.endTime).getTime() - new Date(session.startTime).getTime()
            : null;
          
          console.log(`${sessionId}:`);
          console.log(`  Start: ${new Date(session.startTime).toLocaleString()}`);
          console.log(`  Applications: ${session.totalApplications} (${session.successfulApplications} successful)`);
          if (duration) {
            console.log(`  Duration: ${Math.round(duration / 60000)} minutes`);
          }
          console.log('');
        }
      });

    } catch (error) {
      console.error('❌ Failed to list sessions:', error);
    }
  }

  /**
   * Show session command
   */
  private async showSessionCommand(sessionId: string): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const report = tracker.generateSessionReport(sessionId);
      console.log(report);

    } catch (error) {
      console.error('❌ Failed to show session:', error);
    }
  }

  /**
   * Clean sessions command
   */
  private async cleanSessionsCommand(options: any): Promise<void> {
    try {
      const maxAge = parseInt(options.age);
      const tracker = new ApplicationTracker();
      const cleaned = tracker.cleanOldSessions(maxAge);

      console.log(`🧹 Cleaned ${cleaned} old session files`);

    } catch (error) {
      console.error('❌ Failed to clean sessions:', error);
    }
  }

  /**
   * Latest report command
   */
  private async latestReportCommand(): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const report = tracker.generateSessionReport();
      console.log(report);

    } catch (error) {
      console.error('❌ Failed to generate latest report:', error);
    }
  }

  /**
   * Session report command
   */
  private async sessionReportCommand(sessionId: string): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const report = tracker.generateSessionReport(sessionId);
      console.log(report);

    } catch (error) {
      console.error('❌ Failed to generate session report:', error);
    }
  }

  /**
   * Overall report command
   */
  private async overallReportCommand(): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const stats = tracker.getOverallStats();

      if (!stats) {
        console.log('No data available for overall report');
        return;
      }

      console.log('📊 Overall Statistics Report\\n');
      console.log(`Total Sessions: ${stats.totalSessions}`);
      console.log(`Total Applications: ${stats.totalApplications}`);
      console.log(`Successful Applications: ${stats.totalSuccessful}`);
      console.log(`Failed Applications: ${stats.totalFailed}`);
      console.log(`Skipped Applications: ${stats.totalSkipped}`);
      console.log(`Success Rate: ${stats.successRate}%`);
      console.log(`Average Applications per Session: ${stats.averageApplicationsPerSession}`);

    } catch (error) {
      console.error('❌ Failed to generate overall report:', error);
    }
  }

  /**
   * Export command
   */
  private async exportCommand(sessionId: string): Promise<void> {
    try {
      const tracker = new ApplicationTracker();
      const csvPath = tracker.exportToCSV(sessionId);
      console.log(`✅ Exported session data to: ${csvPath}`);

    } catch (error) {
      console.error('❌ Failed to export session data:', error);
    }
  }

  /**
   * Parse and execute commands
   */
  public async execute(args: string[]): Promise<void> {
    await this.program.parseAsync(args);
  }

  /**
   * Get help text
   */
  public getHelp(): string {
    return this.program.helpInformation();
  }
}

