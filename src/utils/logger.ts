import winston from 'winston';
import * as path from 'path';
import * as fs from 'fs';
import { ConfigManager } from '../config/config';

/**
 * Logger utility for the job automation system
 */
export class Logger {
  private static instance: Logger;
  private logger: winston.Logger;

  private constructor() {
    const config = ConfigManager.getInstance().getConfig();
    
    // Ensure log directory exists
    const logDir = path.dirname(config.logging.filePath);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    // Configure winston logger
    this.logger = winston.createLogger({
      level: config.logging.level,
      format: winston.format.combine(
        winston.format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { service: 'job-automation' },
      transports: [
        // Console transport with colorized output
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
            winston.format.printf(({ timestamp, level, message, ...meta }) => {
              let log = `${timestamp} [${level}]: ${message}`;
              if (Object.keys(meta).length > 0) {
                log += ` ${JSON.stringify(meta)}`;
              }
              return log;
            })
          )
        })
      ]
    });

    // Add file transport if enabled
    if (config.logging.toFile) {
      this.logger.add(new winston.transports.File({
        filename: config.logging.filePath,
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json()
        )
      }));

      // Add error-specific log file
      this.logger.add(new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json()
        )
      }));
    }
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Log info message
   */
  public info(message: string, meta?: any): void {
    this.logger.info(message, meta);
  }

  /**
   * Log warning message
   */
  public warn(message: string, meta?: any): void {
    this.logger.warn(message, meta);
  }

  /**
   * Log error message
   */
  public error(message: string, error?: Error | any): void {
    if (error instanceof Error) {
      this.logger.error(message, {
        error: error.message,
        stack: error.stack,
        ...error
      });
    } else {
      this.logger.error(message, error);
    }
  }

  /**
   * Log debug message
   */
  public debug(message: string, meta?: any): void {
    this.logger.debug(message, meta);
  }

  /**
   * Log job application attempt
   */
  public logApplication(jobTitle: string, company: string, status: string, meta?: any): void {
    this.info(`Application ${status}`, {
      jobTitle,
      company,
      status,
      ...meta
    });
  }

  /**
   * Log session start
   */
  public logSessionStart(sessionId: string): void {
    this.info('Job automation session started', { sessionId });
  }

  /**
   * Log session end
   */
  public logSessionEnd(sessionId: string, summary: any): void {
    this.info('Job automation session completed', {
      sessionId,
      ...summary
    });
  }

  /**
   * Log authentication attempt
   */
  public logAuth(status: 'success' | 'failed', platform: string): void {
    this.info(`Authentication ${status}`, { platform });
  }

  /**
   * Log search results
   */
  public logSearchResults(query: string, resultsCount: number): void {
    this.info('Job search completed', {
      query,
      resultsCount
    });
  }

  /**
   * Create a child logger with additional context
   */
  public child(meta: any): winston.Logger {
    return this.logger.child(meta);
  }

  /**
   * Get the underlying winston logger
   */
  public getLogger(): winston.Logger {
    return this.logger;
  }
}

