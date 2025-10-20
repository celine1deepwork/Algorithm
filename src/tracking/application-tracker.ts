import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../utils/logger';
import { ApplicationResult, ApplicationSession, ApplicationStatus } from '../types/job.types';

/**
 * Application tracking and reporting system
 */
export class ApplicationTracker {
  private logger = Logger.getInstance();
  private trackingPath: string;
  private currentSession: ApplicationSession | null = null;

  constructor(trackingPath: string = './logs/applications') {
    this.trackingPath = trackingPath;
    this.ensureTrackingDirectory();
  }

  /**
   * Ensure tracking directory exists
   */
  private ensureTrackingDirectory(): void {
    if (!fs.existsSync(this.trackingPath)) {
      fs.mkdirSync(this.trackingPath, { recursive: true });
    }
  }

  /**
   * Start a new application session
   */
  public startSession(): string {
    const sessionId = this.generateSessionId();
    
    this.currentSession = {
      sessionId,
      startTime: new Date(),
      totalApplications: 0,
      successfulApplications: 0,
      failedApplications: 0,
      skippedApplications: 0,
      results: [],
      errors: []
    };

    this.logger.logSessionStart(sessionId);
    return sessionId;
  }

  /**
   * End the current session
   */
  public endSession(): ApplicationSession | null {
    if (!this.currentSession) {
      this.logger.warn('No active session to end');
      return null;
    }

    this.currentSession.endTime = new Date();
    
    // Save session to file
    this.saveSession(this.currentSession);
    
    // Log session summary
    const summary = this.getSessionSummary(this.currentSession);
    this.logger.logSessionEnd(this.currentSession.sessionId, summary);
    
    const completedSession = this.currentSession;
    this.currentSession = null;
    
    return completedSession;
  }

  /**
   * Track an application result
   */
  public trackApplication(result: ApplicationResult): void {
    if (!this.currentSession) {
      this.logger.warn('No active session for tracking application');
      return;
    }

    this.currentSession.results.push(result);
    this.currentSession.totalApplications++;

    // Update counters
    switch (result.status) {
      case ApplicationStatus.SUCCESS:
        this.currentSession.successfulApplications++;
        break;
      case ApplicationStatus.FAILED:
      case ApplicationStatus.ERROR:
        this.currentSession.failedApplications++;
        if (result.error) {
          this.currentSession.errors.push(result.error);
        }
        break;
      case ApplicationStatus.SKIPPED:
      case ApplicationStatus.ALREADY_APPLIED:
      case ApplicationStatus.NOT_ELIGIBLE:
        this.currentSession.skippedApplications++;
        break;
    }

    // Save updated session
    if (this.currentSession.totalApplications % 5 === 0) {
      this.saveSession(this.currentSession);
    }

    this.logger.debug(`Tracked application: ${result.jobTitle} - ${result.status}`);
  }

  /**
   * Add error to current session
   */
  public trackError(error: string): void {
    if (!this.currentSession) {
      return;
    }

    this.currentSession.errors.push(error);
    this.saveSession(this.currentSession);
  }

  /**
   * Get current session statistics
   */
  public getCurrentSessionStats(): any {
    if (!this.currentSession) {
      return null;
    }

    return this.getSessionSummary(this.currentSession);
  }

  /**
   * Save session to file
   */
  private saveSession(session: ApplicationSession): void {
    try {
      const filename = `session-${session.sessionId}.json`;
      const filepath = path.join(this.trackingPath, filename);
      
      fs.writeFileSync(filepath, JSON.stringify(session, null, 2));
      
      // Also update the latest session file
      const latestPath = path.join(this.trackingPath, 'latest-session.json');
      fs.writeFileSync(latestPath, JSON.stringify(session, null, 2));
      
    } catch (error) {
      this.logger.error('Failed to save session', error);
    }
  }

  /**
   * Load session from file
   */
  public loadSession(sessionId: string): ApplicationSession | null {
    try {
      const filename = `session-${sessionId}.json`;
      const filepath = path.join(this.trackingPath, filename);
      
      if (!fs.existsSync(filepath)) {
        return null;
      }
      
      const sessionData = fs.readFileSync(filepath, 'utf8');
      return JSON.parse(sessionData);
      
    } catch (error) {
      this.logger.error(`Failed to load session ${sessionId}`, error);
      return null;
    }
  }

  /**
   * Get latest session
   */
  public getLatestSession(): ApplicationSession | null {
    try {
      const latestPath = path.join(this.trackingPath, 'latest-session.json');
      
      if (!fs.existsSync(latestPath)) {
        return null;
      }
      
      const sessionData = fs.readFileSync(latestPath, 'utf8');
      return JSON.parse(sessionData);
      
    } catch (error) {
      this.logger.error('Failed to load latest session', error);
      return null;
    }
  }

  /**
   * List all sessions
   */
  public listSessions(): string[] {
    try {
      const files = fs.readdirSync(this.trackingPath);
      return files
        .filter(file => file.startsWith('session-') && file.endsWith('.json'))
        .map(file => file.replace('session-', '').replace('.json', ''))
        .sort((a, b) => b.localeCompare(a)); // Sort by date descending
        
    } catch (error) {
      this.logger.error('Failed to list sessions', error);
      return [];
    }
  }

  /**
   * Generate session summary report
   */
  public generateSessionReport(sessionId?: string): string {
    try {
      const session = sessionId ? this.loadSession(sessionId) : this.getLatestSession();
      
      if (!session) {
        return 'No session data available';
      }

      const summary = this.getSessionSummary(session);
      const duration = session.endTime 
        ? this.formatDuration(new Date(session.endTime).getTime() - new Date(session.startTime).getTime())
        : 'In progress';

      let report = `
=== Job Application Session Report ===
Session ID: ${session.sessionId}
Start Time: ${new Date(session.startTime).toLocaleString()}
End Time: ${session.endTime ? new Date(session.endTime).toLocaleString() : 'In progress'}
Duration: ${duration}

=== Summary ===
Total Applications: ${session.totalApplications}
Successful: ${session.successfulApplications} (${summary.successRate}%)
Failed: ${session.failedApplications}
Skipped: ${session.skippedApplications}

=== Application Details ===`;

      // Group results by status
      const groupedResults = this.groupResultsByStatus(session.results);
      
      for (const [status, results] of Object.entries(groupedResults)) {
        if (results.length > 0) {
          report += `\n\n${status.toUpperCase()} (${results.length}):\n`;
          results.forEach((result: ApplicationResult) => {
            report += `- ${result.jobTitle} at ${result.company}\n`;
            if (result.error) {
              report += `  Error: ${result.error}\n`;
            }
          });
        }
      }

      if (session.errors.length > 0) {
        report += `\n\n=== Errors ===\n`;
        session.errors.forEach((error, index) => {
          report += `${index + 1}. ${error}\n`;
        });
      }

      return report;
      
    } catch (error) {
      this.logger.error('Failed to generate session report', error);
      return 'Error generating report';
    }
  }

  /**
   * Export session data to CSV
   */
  public exportToCSV(sessionId?: string): string {
    try {
      const session = sessionId ? this.loadSession(sessionId) : this.getLatestSession();
      
      if (!session) {
        throw new Error('No session data available');
      }

      let csv = 'Timestamp,Job Title,Company,Status,Error\n';
      
      session.results.forEach(result => {
        const timestamp = new Date(result.timestamp).toISOString();
        const jobTitle = this.escapeCsvField(result.jobTitle);
        const company = this.escapeCsvField(result.company);
        const status = result.status;
        const error = this.escapeCsvField(result.error || '');
        
        csv += `${timestamp},${jobTitle},${company},${status},${error}\n`;
      });

      // Save CSV file
      const filename = `applications-${session.sessionId}.csv`;
      const filepath = path.join(this.trackingPath, filename);
      fs.writeFileSync(filepath, csv);
      
      this.logger.info(`CSV exported: ${filepath}`);
      return filepath;
      
    } catch (error) {
      this.logger.error('Failed to export CSV', error);
      throw error;
    }
  }

  /**
   * Get application statistics across all sessions
   */
  public getOverallStats(): any {
    try {
      const sessionIds = this.listSessions();
      let totalApplications = 0;
      let totalSuccessful = 0;
      let totalFailed = 0;
      let totalSkipped = 0;
      let totalSessions = 0;

      for (const sessionId of sessionIds) {
        const session = this.loadSession(sessionId);
        if (session) {
          totalApplications += session.totalApplications;
          totalSuccessful += session.successfulApplications;
          totalFailed += session.failedApplications;
          totalSkipped += session.skippedApplications;
          totalSessions++;
        }
      }

      const successRate = totalApplications > 0 ? Math.round((totalSuccessful / totalApplications) * 100) : 0;

      return {
        totalSessions,
        totalApplications,
        totalSuccessful,
        totalFailed,
        totalSkipped,
        successRate,
        averageApplicationsPerSession: totalSessions > 0 ? Math.round(totalApplications / totalSessions) : 0
      };
      
    } catch (error) {
      this.logger.error('Failed to get overall stats', error);
      return null;
    }
  }

  /**
   * Clean old session files
   */
  public cleanOldSessions(maxAgeHours: number = 720): number { // 30 days default
    try {
      const sessionIds = this.listSessions();
      let cleaned = 0;
      const cutoffTime = Date.now() - (maxAgeHours * 60 * 60 * 1000);

      for (const sessionId of sessionIds) {
        const session = this.loadSession(sessionId);
        if (session) {
          const sessionTime = new Date(session.startTime).getTime();
          if (sessionTime < cutoffTime) {
            const filename = `session-${sessionId}.json`;
            const filepath = path.join(this.trackingPath, filename);
            fs.unlinkSync(filepath);
            cleaned++;
          }
        }
      }

      if (cleaned > 0) {
        this.logger.info(`Cleaned ${cleaned} old session files`);
      }

      return cleaned;
      
    } catch (error) {
      this.logger.error('Failed to clean old sessions', error);
      return 0;
    }
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}-${random}`;
  }

  /**
   * Get session summary
   */
  private getSessionSummary(session: ApplicationSession): any {
    const successRate = session.totalApplications > 0 
      ? Math.round((session.successfulApplications / session.totalApplications) * 100)
      : 0;

    return {
      sessionId: session.sessionId,
      totalApplications: session.totalApplications,
      successfulApplications: session.successfulApplications,
      failedApplications: session.failedApplications,
      skippedApplications: session.skippedApplications,
      successRate,
      errorCount: session.errors.length,
      duration: session.endTime 
        ? new Date(session.endTime).getTime() - new Date(session.startTime).getTime()
        : null
    };
  }

  /**
   * Group results by status
   */
  private groupResultsByStatus(results: ApplicationResult[]): { [key: string]: ApplicationResult[] } {
    const grouped: { [key: string]: ApplicationResult[] } = {};
    
    for (const result of results) {
      if (!grouped[result.status]) {
        grouped[result.status] = [];
      }
      grouped[result.status].push(result);
    }
    
    return grouped;
  }

  /**
   * Format duration in human readable format
   */
  private formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Escape CSV field
   */
  private escapeCsvField(field: string): string {
    if (field.includes(',') || field.includes('"') || field.includes('\n')) {
      return `"${field.replace(/"/g, '""')}"`;
    }
    return field;
  }
}

