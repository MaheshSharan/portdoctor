# Contributing to PortDoctor

Thank you for considering contributing to PortDoctor! This document provides guidelines and instructions for contributing.

## Code of Conduct

Be respectful and constructive in all interactions. We're here to build something useful together.

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/MaheshSharan/portdoctor/issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs actual behavior
   - Your environment (OS, Node version)
   - Screenshots if applicable

### Suggesting Features

1. Check existing [Issues](https://github.com/MaheshSharan/portdoctor/issues) for similar suggestions
2. Create a new issue with:
   - Clear description of the feature
   - Use cases and benefits
   - Possible implementation approach

### Pull Requests

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Make your changes
4. Test thoroughly on your platform
5. Commit with clear messages: `git commit -m "Add feature: description"`
6. Push to your fork: `git push origin feature/your-feature-name`
7. Open a Pull Request with:
   - Clear description of changes
   - Reference to related issues
   - Screenshots/examples if applicable

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/portdoctor.git
cd portdoctor

# Install dependencies
npm install

# Test locally
node bin/portdoctor.js 3000
```

## Code Style

- Use ES modules (import/export)
- Follow existing code formatting
- Add comments for complex logic
- Keep functions focused and small
- Use meaningful variable names

## Testing

Before submitting a PR:

1. Test on your platform (Windows/macOS/Linux)
2. Test all affected commands
3. Verify no breaking changes
4. Check for console errors

## Commit Messages

- Use present tense: "Add feature" not "Added feature"
- Be descriptive but concise
- Reference issues: "Fix #123: Description"

## Questions?

Feel free to open an issue for any questions or clarifications.

Thank you for contributing! 🎉
