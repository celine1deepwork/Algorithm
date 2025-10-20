# Assets Directory

This directory contains your CV/resume files and other assets used by the automation system.

## CV/Resume Files

Place your resume file here and update the `CV_FILE_PATH` in your `.env` file:

```env
CV_FILE_PATH=./assets/resume.pdf
```

### Supported Formats
- **PDF** (recommended)
- DOC
- DOCX

### Requirements
- Maximum file size: 5MB
- Professional formatting
- Up-to-date information
- Clear, readable text

### Example Structure
```
assets/
├── resume.pdf              # Main resume
├── cover-letter.pdf        # Optional cover letter template
├── portfolio-resume.pdf    # Portfolio-focused version
└── senior-resume.pdf       # Senior role version
```

## Usage Tips

1. **Keep multiple versions** for different job types
2. **Update regularly** with new skills and experience
3. **Test file accessibility** before running automation
4. **Use descriptive filenames** for organization

## File Validation

The system will validate your CV file for:
- File existence and accessibility
- File size limits
- Supported format
- Basic content checks

Run validation with:
```bash
npm run dev -- config validate
```

