/**
 * Configuration types for the job automation system
 */

export interface AuthConfig {
  email: string;
  password: string;
}

export interface JobSearchConfig {
  keywords: string[];
  location: string;
  experienceLevel: string[];
  jobType: string[];
  maxApplicationsPerRun: number;
  easyApplyOnly: boolean;
}

export interface ApplicationConfig {
  cvFilePath: string;
  applicationDelayMin: number;
  applicationDelayMax: number;
  skipCoverLetter: boolean;
}

export interface BrowserConfig {
  headless: boolean;
  browser: 'chromium' | 'firefox' | 'webkit';
  viewportWidth: number;
  viewportHeight: number;
}

export interface LoggingConfig {
  level: 'error' | 'warn' | 'info' | 'debug';
  toFile: boolean;
  filePath: string;
}

export interface SafetyConfig {
  dryRun: boolean;
  enableScreenshots: boolean;
  screenshotPath: string;
  requestDelayMin: number;
  requestDelayMax: number;
  maxRetries: number;
}

export interface PlatformConfig {
  baseUrl: string;
  name: 'linkedin' | 'indeed' | 'glassdoor';
}

export interface AppConfig {
  auth: AuthConfig;
  jobSearch: JobSearchConfig;
  application: ApplicationConfig;
  browser: BrowserConfig;
  logging: LoggingConfig;
  safety: SafetyConfig;
  platform: PlatformConfig;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

