# 🛠️ Setup Guide

This guide will walk you through setting up the Job Application Automation system step by step.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([Download here](https://nodejs.org/))
- **npm** or **yarn** package manager
- A **LinkedIn account** with valid credentials
- Your **resume/CV** in PDF format (recommended) or DOC/DOCX
- Basic familiarity with command line interface

## Step-by-Step Setup

### 1. Project Installation

```bash
# Clone the repository
git clone <repository-url>
cd job-automation-playwright

# Install dependencies
npm install

# Install Playwright browsers
npm run install-browsers
```

### 2. Initial Configuration

Run the setup command to create your configuration:

```bash
npm run dev -- setup
```

This will:
- Create a `.env` file from the example
- Validate your configuration
- Show next steps

### 3. Configure Credentials

Edit the `.env` file with your information:

```bash
# Open .env file in your preferred editor
nano .env
# or
code .env
```

**Required settings:**
```env
# LinkedIn Credentials (REQUIRED)
LINKEDIN_EMAIL=your-email@example.com
LINKEDIN_PASSWORD=your-secure-password

# CV File Path (REQUIRED)
CV_FILE_PATH=./assets/resume.pdf
```

### 4. Add Your Resume

Create the assets directory and add your CV:

```bash
mkdir -p assets
# Copy your resume to assets/resume.pdf
cp /path/to/your/resume.pdf assets/resume.pdf
```

**Supported formats:**
- PDF (recommended)
- DOC
- DOCX

**File requirements:**
- Maximum size: 5MB
- Clear, professional formatting
- Up-to-date information

### 5. Validate Configuration

Check that everything is configured correctly:

```bash
npm run dev -- config validate
```

You should see:
```
✅ Configuration is valid
```

If there are errors, fix them before proceeding.

### 6. Test Run

Perform a dry run to test your setup:

```bash
npm run dev -- run --dry-run --verbose
```

This will:
- Test login to LinkedIn
- Search for jobs matching your criteria
- Show what jobs would be processed
- **Not submit any applications**

### 7. First Real Run

If the dry run works correctly, try a small real run:

```bash
npm run dev -- run --max-applications 2
```

This will apply to maximum 2 jobs as a test.

## Configuration Details

### Essential Settings

```env
# Authentication
LINKEDIN_EMAIL=your-email@example.com
LINKEDIN_PASSWORD=your-secure-password

# Job Search
JOB_KEYWORDS=Test Automation,QA Automation,Software Test Engineer
LOCATION=United States
MAX_APPLICATIONS_PER_RUN=10

# Application
CV_FILE_PATH=./assets/resume.pdf
EASY_APPLY_ONLY=true

# Browser
HEADLESS=false  # Set to true for background operation
BROWSER=chromium
```

### Optional Advanced Settings

```env
# Experience Levels
EXPERIENCE_LEVEL=entry,associate,mid-senior

# Job Types
JOB_TYPE=full-time,contract

# Delays (milliseconds)
APPLICATION_DELAY_MIN=5000
APPLICATION_DELAY_MAX=15000
REQUEST_DELAY_MIN=2000
REQUEST_DELAY_MAX=5000

# Safety
DRY_RUN=false
ENABLE_SCREENSHOTS=true
MAX_RETRIES=3

# Logging
LOG_LEVEL=info
LOG_TO_FILE=true
```

## Directory Structure

After setup, your project should look like:

```
job-automation-playwright/
├── .env                   # Your configuration
├── assets/
│   └── resume.pdf        # Your CV file
├── logs/                 # Application logs
│   ├── screenshots/      # Debug screenshots
│   └── applications/     # Session tracking
├── src/                  # Source code
└── node_modules/         # Dependencies
```

## Troubleshooting Setup

### Common Issues

**1. Node.js Version Error**
```bash
# Check Node.js version
node --version
# Should be 18.0.0 or higher
```

**2. Playwright Installation Issues**
```bash
# Reinstall Playwright browsers
npx playwright install
# or with dependencies
npx playwright install --with-deps
```

**3. Permission Errors**
```bash
# On macOS/Linux, you might need:
sudo npm install -g playwright
```

**4. CV File Not Found**
```bash
# Check file path and permissions
ls -la assets/
# Ensure the file exists and is readable
```

**5. Configuration Validation Fails**
```bash
# Check specific errors
npm run dev -- config validate
# Fix each error listed
```

### LinkedIn-Specific Issues

**1. Two-Factor Authentication (2FA)**
- If you have 2FA enabled, you may need to:
  - Use an app password instead of your regular password
  - Temporarily disable 2FA for automation (not recommended)
  - Handle 2FA prompts manually during first login

**2. Account Security**
- LinkedIn may flag automated activity
- Use reasonable delays and limits
- Don't run the automation too frequently
- Consider using a dedicated test account

**3. Login Issues**
- Verify credentials are correct
- Check for account lockouts
- Try logging in manually first
- Clear browser data if needed

## Security Best Practices

### Credential Security

1. **Never commit `.env` file** to version control
2. **Use strong, unique passwords**
3. **Consider app passwords** if available
4. **Regularly rotate credentials**

### Safe Usage

1. **Start with dry runs** to test configuration
2. **Use reasonable application limits** (5-10 per day)
3. **Monitor for platform warnings** or restrictions
4. **Respect rate limits** and delays
5. **Review applications** before they're sent

## Next Steps

After successful setup:

1. **Read the main README** for usage instructions
2. **Check the configuration guide** for advanced options
3. **Review the CLI commands** for all available features
4. **Set up monitoring** for application tracking
5. **Plan your automation schedule** responsibly

## Getting Help

If you encounter issues:

1. **Check the logs** in `./logs/` directory
2. **Run with verbose logging**: `--verbose` flag
3. **Use dry-run mode** to debug: `--dry-run`
4. **Review configuration**: `npm run dev -- config show`
5. **Check status**: `npm run dev -- status`

## Verification Checklist

Before running automation, verify:

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] Playwright browsers installed
- [ ] `.env` file configured with credentials
- [ ] CV file exists and is accessible
- [ ] Configuration validates successfully
- [ ] Dry run completes without errors
- [ ] Test run with 1-2 applications works

Once all items are checked, you're ready to use the automation system! 🚀

