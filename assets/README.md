# Assets Directory

Place your resume/CV file here for the automation to use.

## Required Files

### Resume/CV
- **Filename**: `resume.pdf` (or update `CV_FILE_PATH` in `.env`)
- **Format**: PDF (recommended), DOC, or DOCX
- **Size**: Maximum 5MB
- **Content**: Up-to-date resume with relevant experience

## File Requirements

### Resume Content Should Include:
- Contact information
- Professional summary
- Relevant work experience
- Technical skills (automation tools, programming languages)
- Education
- Certifications (if applicable)

### Technical Skills for Automation Engineer Roles:
- Test automation frameworks (Selenium, Playwright, Cypress)
- Programming languages (Python, Java, JavaScript, C#)
- CI/CD tools (Jenkins, GitLab CI, GitHub Actions)
- Testing methodologies (Agile, TDD, BDD)
- API testing tools (Postman, REST Assured)
- Version control (Git)
- Cloud platforms (AWS, Azure, GCP)

## Usage

The automation will automatically upload your resume when job applications require it. Make sure:

1. ✅ File exists at the specified path
2. ✅ File is readable and not corrupted
3. ✅ Content is professional and up-to-date
4. ✅ File size is under 5MB

## Example Structure

```
assets/
├── resume.pdf              # Main resume file
├── cover-letter.pdf        # Optional cover letter
└── portfolio-resume.pdf    # Alternative version
```

## Validation

Run the test suite to verify your resume file:

```bash
npm test
```

The test will check:
- File existence
- File size
- File accessibility
- Configuration validity

