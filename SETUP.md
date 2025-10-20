# 🛠️ Setup Guide

Complete setup instructions for the LinkedIn Job Application Automation system.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** ([Download here](https://nodejs.org/))
- **npm** or **yarn** package manager
- **LinkedIn account** with valid credentials
- **Resume/CV** in PDF format
- **Basic command line knowledge**

## Step-by-Step Setup

### 1. Project Installation

```bash
# Clone the repository
git clone <repository-url>
cd linkedin-job-automation

# Install dependencies
npm install

# Install Playwright browsers
npm run install-browsers
```

### 2. Configuration Setup

```bash
# Create configuration file
cp .env.example .env

# Edit the configuration file
nano .env
# or
code .env
```

### 3. Configure Credentials

Edit the `.env` file with your information:

```env
# LinkedIn Credentials (REQUIRED)
LINKEDIN_EMAIL=your-email@example.com
LINKEDIN_PASSWORD=your-secure-password

# Job Search Settings
JOB_TITLE=Automation Engineer
LOCATION=United States
EXPERIENCE_LEVELS=entry,associate
MAX_APPLICATIONS_PER_RUN=10

# CV Settings
CV_FILE_PATH=./assets/resume.pdf

# Browser Settings
HEADLESS=false
BROWSER_TYPE=chromium

# US Work Authorization
US_WORK_AUTHORIZED=true
US_PERMANENT_RESIDENT=true
US_CITIZEN=true

# Safety Settings
DRY_RUN=false
ENABLE_SCREENSHOTS=true
APPLICATION_DELAY_MIN=3000
APPLICATION_DELAY_MAX=8000
```

### 4. Add Your Resume

```bash
# Create assets directory (if not exists)
mkdir -p assets

# Copy your resume to the assets directory
cp /path/to/your/resume.pdf assets/resume.pdf

# Verify the file
ls -la assets/resume.pdf
```

### 5. Validate Setup

```bash
# Run the test suite
npm test

# Check configuration
node src/main.js --config
```

You should see:
```
✅ Configuration is valid
✅ CV file found: ./assets/resume.pdf
✅ Browser launched successfully
```

### 6. Test Run

Perform a dry run to test your setup:

```bash
# Dry run (no actual applications)
DRY_RUN=true npm start
```

This will:
- Test LinkedIn login
- Search for jobs
- Show what jobs would be processed
- **Not submit any applications**

### 7. First Real Run

If the dry run works correctly:

```bash
# Start with a small number
MAX_APPLICATIONS_PER_RUN=2 npm start
```

## Configuration Details

### Required Settings

```env
# These are mandatory
LINKEDIN_EMAIL=your-email@example.com
LINKEDIN_PASSWORD=your-password
CV_FILE_PATH=./assets/resume.pdf
```

### Job Search Settings

```env
# Customize your job search
JOB_TITLE=Automation Engineer
LOCATION=United States
EXPERIENCE_LEVELS=entry,associate,mid-senior
MAX_APPLICATIONS_PER_RUN=10
```

**Experience Level Options:**
- `entry` - Entry level positions
- `associate` - Associate level positions  
- `mid-senior` - Mid-senior level positions
- `director` - Director level positions

### Browser Settings

```env
# Browser configuration
HEADLESS=false          # true = background, false = visible
BROWSER_TYPE=chromium   # chromium, firefox, webkit
VIEWPORT_WIDTH=1920
VIEWPORT_HEIGHT=1080
PAGE_LOAD_TIMEOUT=30000
```

### Safety Settings

```env
# Safety and testing
DRY_RUN=false                    # true = test mode
ENABLE_SCREENSHOTS=true          # Capture debug screenshots
APPLICATION_DELAY_MIN=3000       # Minimum delay between applications (ms)
APPLICATION_DELAY_MAX=8000       # Maximum delay between applications (ms)
MAX_RETRIES=3                    # Retry attempts for failed actions
```

### Work Authorization Settings

```env
# Auto-answer work authorization questions
US_WORK_AUTHORIZED=true          # "Are you authorized to work in the US?"
US_PERMANENT_RESIDENT=true       # "Are you a permanent resident?"
US_CITIZEN=true                  # "Are you a US citizen?"
```

## Troubleshooting Setup

### Common Issues

**1. Node.js Version Error**
```bash
# Check Node.js version
node --version
# Should be 18.0.0 or higher

# Update Node.js if needed
# Visit https://nodejs.org/
```

**2. Playwright Installation Issues**
```bash
# Reinstall Playwright browsers
npx playwright install

# Install system dependencies (Linux)
npx playwright install-deps
```

**3. Permission Errors**
```bash
# On macOS/Linux, you might need:
sudo npm install -g playwright

# Or use npx instead:
npx playwright install
```

**4. CV File Not Found**
```bash
# Check file path and permissions
ls -la assets/
file assets/resume.pdf

# Ensure the file exists and is readable
chmod 644 assets/resume.pdf
```

**5. Configuration Validation Fails**
```bash
# Check specific errors
npm test

# Validate configuration
node src/main.js --config

# Fix each error listed
```

### LinkedIn-Specific Issues

**1. Login Issues**
- Verify credentials are correct
- Check for account lockouts or security alerts
- Try logging in manually first
- Disable 2FA temporarily (not recommended for production)

**2. Account Security**
- LinkedIn may flag automated activity
- Use reasonable delays and limits
- Don't run automation too frequently
- Consider using a dedicated test account for development

**3. Rate Limiting**
- Start with small application limits (2-5)
- Increase delays between applications
- Monitor for platform warnings
- Respect LinkedIn's usage policies

## Security Best Practices

### Credential Security

1. **Never commit `.env` file** to version control
2. **Use strong, unique passwords**
3. **Consider app passwords** if available
4. **Regularly rotate credentials**
5. **Monitor account activity**

### Safe Usage

1. **Start with dry runs** to test configuration
2. **Use reasonable application limits** (5-10 per day)
3. **Monitor for platform warnings** or restrictions
4. **Respect rate limits** and delays
5. **Review applications** before they're sent

## Directory Structure After Setup

```
linkedin-job-automation/
├── .env                      # Your configuration (DO NOT COMMIT)
├── .env.example              # Configuration template
├── package.json              # Dependencies
├── README.md                 # Main documentation
├── SETUP.md                  # This file
├── .gitignore               # Git ignore rules
├── src/                     # Source code
│   ├── main.js              # Main entry point
│   ├── config.js            # Configuration management
│   ├── linkedin.js          # LinkedIn automation
│   ├── browser.js           # Browser management
│   ├── logger.js            # Logging system
│   └── test.js              # Test suite
├── assets/                  # Your files
│   ├── resume.pdf           # Your CV file
│   └── README.md            # Assets documentation
├── logs/                    # Generated logs
│   ├── application.log      # Application logs
│   ├── error.log           # Error logs
│   └── screenshots/        # Debug screenshots
└── node_modules/           # Dependencies (auto-generated)
```

## Verification Checklist

Before running the automation, verify:

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] Playwright browsers installed (`npm run install-browsers`)
- [ ] `.env` file configured with credentials
- [ ] Resume file exists at specified path
- [ ] Configuration validates successfully (`npm test`)
- [ ] Dry run completes without errors (`DRY_RUN=true npm start`)
- [ ] Test run with 1-2 applications works

## Next Steps

Once setup is complete:

1. **Read the main README** for usage instructions
2. **Start with dry runs** to familiarize yourself
3. **Monitor logs** for any issues
4. **Adjust configuration** based on results
5. **Scale up gradually** as you gain confidence

## Getting Help

If you encounter issues:

1. **Check the logs** in `./logs/` directory
2. **Run tests** with `npm test`
3. **Use dry-run mode** to debug: `DRY_RUN=true npm start`
4. **Review configuration**: `node src/main.js --config`
5. **Check screenshots** in `./logs/screenshots/`

## Support

For additional help:
- Review the main README.md
- Check the troubleshooting section
- Examine log files for specific errors
- Test individual components with the test suite

---

**You're all set! 🚀**

Run `DRY_RUN=true npm start` to test your setup, then `npm start` to begin automating your job applications!

