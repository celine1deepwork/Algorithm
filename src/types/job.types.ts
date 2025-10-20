/**
 * Job-related types for the automation system
 */

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  postedDate: string;
  isEasyApply: boolean;
  experienceLevel: string;
  jobType: string;
  salary?: string;
  benefits?: string[];
}

export interface ApplicationResult {
  jobId: string;
  jobTitle: string;
  company: string;
  status: ApplicationStatus;
  timestamp: Date;
  error?: string;
  screenshotPath?: string;
}

export enum ApplicationStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  ALREADY_APPLIED = 'already_applied',
  NOT_ELIGIBLE = 'not_eligible',
  ERROR = 'error'
}

export interface SearchFilters {
  keywords: string[];
  location: string;
  experienceLevel: string[];
  jobType: string[];
  datePosted: 'past-24h' | 'past-week' | 'past-month' | 'any';
  easyApplyOnly: boolean;
}

export interface SearchResults {
  jobs: JobListing[];
  totalCount: number;
  currentPage: number;
  hasNextPage: boolean;
}

export interface ApplicationSession {
  sessionId: string;
  startTime: Date;
  endTime?: Date;
  totalApplications: number;
  successfulApplications: number;
  failedApplications: number;
  skippedApplications: number;
  results: ApplicationResult[];
  errors: string[];
}

