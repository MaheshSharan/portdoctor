# Changelog

All notable changes to PortDoctor will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2025-11-06

### Added

- **List Command**: View all ports currently in use with `portdoctor list`
- **Multiple Ports Support**: Kill multiple ports at once (e.g., `portdoctor 3000,8080,5000`)
- **Port Range Support**: Kill port ranges (e.g., `portdoctor 3000-3010`)
- **Interactive Mode**: Visual checkbox selection interface with `portdoctor interactive`
- **Watch Mode**: Continuously monitor and auto-kill processes with `portdoctor watch <port>`
- **Info Command**: Get detailed process information with `portdoctor info <port>`
- **Report Generation**: Export port usage as JSON or CSV with `portdoctor report --json|--csv`
- **Dev Preset**: Quick command to kill common dev ports with `portdoctor dev`
- **Process Details**: Display command line, memory usage, and start time
- **Port Scanner**: Core module to scan all ports in use on the system
- **Enhanced README**: Added badges, comprehensive documentation, and examples
- **Contributing Guidelines**: Added CONTRIBUTING.md for contributors
- **Changelog**: Added this changelog file

### Changed

- Updated CLI architecture to support multiple commands
- Improved error handling across all commands
- Enhanced output formatting with better tables and summaries
- Updated package keywords for better discoverability

### Technical

- Added 8 new command modules (list, multiple, range, interactive, watch, info, report, presets)
- Added scanner module for system-wide port detection
- Added details module for extended process information
- Upgraded version to 2.0.0

## [1.0.0] - 2025-11-06

### Added

- Initial release of PortDoctor
- Single port detection and killing
- Cross-platform support (Windows, macOS, Linux)
- Force mode (`--force` flag)
- Silent mode (`--silent` flag)
- Action logging to `~/.portdoctor/history.log`
- Color-coded output with chalk
- Animated spinners with ora
- Interactive confirmation prompts
- Comprehensive README documentation
- MIT License
- Professional project structure

### Features

- Detect processes using specific ports
- Kill processes with confirmation
- Platform-specific command execution (netstat/lsof, taskkill/kill)
- Persistent logging of all operations
- Beautiful terminal output
- Error handling and validation

[2.0.0]: https://github.com/MaheshSharan/portdoctor/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/MaheshSharan/portdoctor/releases/tag/v1.0.0
