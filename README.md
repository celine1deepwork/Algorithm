# 🤖 Job Application Automation with Playwright

An intelligent, automated job application system built with TypeScript and Playwright. This tool automatically searches for Test Automation jobs on LinkedIn, applies filters for United States location and Easy Apply positions, and submits applications with your CV.

## ✨ Features

- 🔐 **Secure Authentication** - Automated login with session management
- 🎯 **Smart Job Filtering** - Location, Easy Apply, experience level, and keyword filters
- 📄 **Automatic CV Upload** - Handles resume uploads and form filling
- 🛡️ **Anti-Detection** - Human-like behavior patterns and stealth mode
- 📊 **Comprehensive Tracking** - Detailed logging and application statistics
- 🔄 **Session Management** - Persistent login sessions across runs
- 📈 **Reporting System** - Generate detailed reports and export to CSV
- ⚙️ **Configurable** - Extensive configuration options via environment variables
- 🚀 **CLI Interface** - Easy-to-use command-line interface

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- A LinkedIn account
- Your resume/CV in PDF format

### Installation

1. **Clone and setup the project:**
```bash
git clone <repository-url>
cd job-automation-playwright
npm install
```

2. **Install Playwright browsers:**
```bash
npm run install-browsers
```

3. **Setup configuration:**
```bash
npm run dev -- setup
```

4. **Configure your credentials:**
```bash
cp .env.example .env
# Edit .env file with your LinkedIn credentials and settings
```

5. **Add your CV:**
```bash
mkdir -p assets
# Copy your resume.pdf to assets/resume.pdf
```

### Basic Usage

**Test run (recommended first):**
```bash
npm run dev -- run --dry-run
```

**Start automation:**
```bash
npm run dev -- run
```

**Run with custom settings:**
```bash
npm run dev -- run --max-applications 5 --headless
```

## 📋 Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
# LinkedIn Credentials
LINKEDIN_EMAIL=your-email@example.com
LINKEDIN_PASSWORD=your-secure-password

# Job Search Settings
JOB_KEYWORDS=Test Automation,QA Automation,Software Test Engineer
LOCATION=United States
MAX_APPLICATIONS_PER_RUN=10

# CV Settings
CV_FILE_PATH=./assets/resume.pdf

# Browser Settings
HEADLESS=false
BROWSER=chromium

# Safety Settings
DRY_RUN=false
APPLICATION_DELAY_MIN=5000
APPLICATION_DELAY_MAX=15000
```

### Key Configuration Options

| Setting | Description | Default |
|---------|-------------|---------|
| `JOB_KEYWORDS` | Comma-separated job search terms | Test Automation |
| `LOCATION` | Job location filter | United States |
| `MAX_APPLICATIONS_PER_RUN` | Maximum applications per session | 10 |
| `EASY_APPLY_ONLY` | Only apply to Easy Apply jobs | true |
| `APPLICATION_DELAY_MIN/MAX` | Delay between applications (ms) | 5000-15000 |
| `HEADLESS` | Run browser in background | false |
| `DRY_RUN` | Test mode without actual applications | false |

## 🎮 CLI Commands

### Main Commands

```bash
# Run automation
npm run dev -- run [options]

# Configuration management
npm run dev -- config validate
npm run dev -- config show
npm run dev -- config init

# Session management
npm run dev -- session list
npm run dev -- session show <sessionId>
npm run dev -- session clean

# Reports
npm run dev -- report latest
npm run dev -- report overall
npm run dev -- report export <sessionId>

# Status and setup
npm run dev -- status
npm run dev -- setup
```

### Command Options

```bash
# Run options
--dry-run              # Test mode, no actual applications
--headless             # Run browser in background
--verbose              # Enable debug logging
--max-applications 5   # Limit applications per run

# Examples
npm run dev -- run --dry-run --verbose
npm run dev -- run --max-applications 3 --headless
```

## 📊 Tracking & Reports

### Session Tracking

Every automation run creates a session with detailed tracking:

- Application attempts and results
- Success/failure rates
- Error logging
- Timing information
- Screenshots (if enabled)

### Generate Reports

```bash
# Latest session report
npm run dev -- report latest

# Specific session report
npm run dev -- report session 2024-01-20T10-30-00-abc123

# Overall statistics
npm run dev -- report overall

# Export to CSV
npm run dev -- report export 2024-01-20T10-30-00-abc123
```

### View Status

```bash
npm run dev -- status
```

## 🛡️ Safety Features

### Anti-Detection Measures

- **Human-like behavior**: Random delays, natural mouse movements
- **Stealth mode**: Browser fingerprint masking
- **Rate limiting**: Configurable delays between actions
- **Session persistence**: Maintains login state across runs

### Safety Settings

```env
# Enable screenshots for debugging
ENABLE_SCREENSHOTS=true
SCREENSHOT_PATH=./logs/screenshots

# Request delays (milliseconds)
REQUEST_DELAY_MIN=2000
REQUEST_DELAY_MAX=5000

# Maximum retry attempts
MAX_RETRIES=3
```

## 📁 Project Structure

```
job-automation-playwright/
├── src/
│   ├── auth/              # Authentication & session management
│   ├── application/       # Job application logic
│   ├── search/            # Job search & filtering
│   ├── config/            # Configuration management
│   ├── utils/             # Utilities & helpers
│   ├── tracking/          # Application tracking
│   ├── cli/               # Command-line interface
│   ├── orchestrator/      # Main automation orchestrator
│   └── types/             # TypeScript type definitions
├── logs/                  # Application logs & screenshots
├── assets/                # CV files and resources
├── docs/                  # Documentation
└── examples/              # Usage examples
```

## 🔧 Development

### Build & Run

```bash
# Development mode
npm run dev

# Build for production
npm run build

# Run built version
npm start

# Linting & formatting
npm run lint
npm run format
```

### Testing

```bash
# Run Playwright tests
npm test

# Run specific test
npx playwright test auth.spec.ts
```

## 📚 Advanced Usage

### Custom Job Search Filters

```env
# Experience levels
EXPERIENCE_LEVEL=entry,associate,mid-senior

# Job types
JOB_TYPE=full-time,contract

# Date posted filter
DATE_POSTED=past-week
```

### Multiple Browser Support

```env
# Browser options: chromium, firefox, webkit
BROWSER=chromium

# Custom viewport
VIEWPORT_WIDTH=1920
VIEWPORT_HEIGHT=1080
```

### Session Management

```bash
# List all sessions
npm run dev -- session list

# View session details
npm run dev -- session show <sessionId>

# Clean old sessions (older than 30 days)
npm run dev -- session clean --age 720
```

## 🚨 Important Notes

### Legal & Ethical Considerations

- ✅ **Use responsibly**: Only apply to jobs you're genuinely interested in
- ✅ **Respect rate limits**: Don't overwhelm job platforms
- ✅ **Review applications**: Check generated applications before submission
- ✅ **Platform compliance**: Follow LinkedIn's terms of service

### Best Practices

1. **Start with dry-run mode** to test your configuration
2. **Use reasonable application limits** (5-10 per run)
3. **Review and customize** the auto-generated cover letters
4. **Monitor logs** for any issues or errors
5. **Keep your CV updated** and relevant

### Troubleshooting

**Common Issues:**

1. **Login fails**: Check credentials, enable 2FA if required
2. **CV upload fails**: Verify file path and format (PDF recommended)
3. **No jobs found**: Adjust search keywords and filters
4. **Rate limiting**: Increase delays in configuration

**Debug Mode:**
```bash
npm run dev -- run --verbose --dry-run
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

- 📖 Check the documentation in `/docs`
- 🐛 Report issues on GitHub
- 💡 Feature requests welcome

---

**⚠️ Disclaimer**: This tool is for educational and personal use. Users are responsible for complying with platform terms of service and applicable laws. Use responsibly and ethically.

