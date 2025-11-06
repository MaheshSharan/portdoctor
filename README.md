# PortDoctor

[![npm version](https://img.shields.io/npm/v/portdoctor.svg)](https://www.npmjs.com/package/portdoctor)
[![npm downloads](https://img.shields.io/npm/dm/portdoctor.svg)](https://www.npmjs.com/package/portdoctor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/node/v/portdoctor.svg)](https://nodejs.org)

A powerful, cross-platform CLI tool for managing ports and processes. Detect, kill, and monitor processes blocking your ports with an intuitive interface and advanced features.

**⭐ If you find this tool helpful, please consider giving it a star on [GitHub](https://github.com/MaheshSharan/portdoctor)!**

## Features

- **Smart Detection** - Automatically finds processes using specific ports
- **Multiple Port Operations** - Kill multiple ports or port ranges at once
- **Interactive Mode** - Visual selection interface for choosing ports to kill
- **Watch Mode** - Continuously monitor and auto-kill processes on a port
- **Port Listing** - View all ports currently in use
- **Detailed Info** - Get comprehensive process information
- **Export Reports** - Generate JSON or CSV reports of port usage
- **Port Presets** - Quick commands for common development ports
- **Safe Termination** - Confirms before killing (unless forced)
- **Action Logging** - Keeps a history of all operations
- **Beautiful Output** - Color-coded messages and formatted tables
- **Cross-Platform** - Works seamlessly on Windows, macOS, and Linux

## Installation

### Global Installation

```bash
npm install -g portdoctor
```

### Use with npx (No Installation Required)

```bash
npx portdoctor <port>
```

## Quick Start

```bash
# Kill a single port
portdoctor 3000

# List all ports in use
portdoctor list

# Interactive mode
portdoctor interactive

# Kill multiple ports
portdoctor 3000,8080,5000 --force

# Kill port range
portdoctor 3000-3010 --force

# Watch a port
portdoctor watch 3000

# Get detailed info
portdoctor info 3000

# Kill common dev ports
portdoctor dev --force
```

## Commands

### Single Port

Kill a process using a specific port:

```bash
portdoctor 3000
portdoctor 3000 --force          # Skip confirmation
portdoctor 3000 --silent         # No logging
portdoctor 3000 -f -s            # Combined options
```

### Multiple Ports

Kill processes on multiple ports at once:

```bash
portdoctor 3000,8080,5000
portdoctor 3000,8080,5000 --force
```

### Port Range

Kill all processes in a port range:

```bash
portdoctor 3000-3010
portdoctor 8000-8100 --force
```

### List All Ports

Display all ports currently in use:

```bash
portdoctor list
```

Output:
```
PORT    PID     PROCESS
──────────────────────────────────────────────────
3000    12345   node.exe
8080    67890   java.exe
5000    11111   python.exe
──────────────────────────────────────────────────
Total: 3 port(s) in use
```

### Interactive Mode

Select ports to kill from a visual list:

```bash
portdoctor interactive
portdoctor interactive --force   # Skip final confirmation
```

### Watch Mode

Continuously monitor a port and auto-kill any process that uses it:

```bash
portdoctor watch 3000
```

Press `Ctrl+C` to stop watching.

### Port Info

Get detailed information about a process using a port:

```bash
portdoctor info 3000
```

Output:
```
Process Information:
──────────────────────────────────────────────────
Port:         3000
PID:          12345
Process:      node.exe
Command:      node server.js
Memory:       125.50 MB
Started:      2025-11-06 14:30:00
──────────────────────────────────────────────────
```

### Generate Report

Export port usage information:

```bash
portdoctor report --json         # JSON format
portdoctor report --csv          # CSV format
```

### Dev Preset

Kill common development ports (3000, 8080, 5000, 4200, 8000, 9000):

```bash
portdoctor dev
portdoctor dev --force
```

## Command Reference

```
portdoctor [ports] [options]              Kill single/multiple ports or range
portdoctor list                           List all ports in use
portdoctor interactive [options]          Interactive port selection
portdoctor watch <port>                   Watch and auto-kill on port
portdoctor info <port>                    Show detailed process info
portdoctor report [--json|--csv]          Generate port usage report
portdoctor dev [options]                  Kill common dev ports

Options:
  -f, --force        Force kill without confirmation
  -s, --silent       Silent mode (no logs)
  -V, --version      Output version number
  -h, --help         Display help
```

## Examples

### Example 1: Clean Development Environment

```bash
# Kill all common dev ports at once
portdoctor dev --force
```

### Example 2: Free Up Port Range for Testing

```bash
# Clear ports 8000-8010 for microservices
portdoctor 8000-8010 --force
```

### Example 3: Monitor Critical Port

```bash
# Keep port 3000 free for your app
portdoctor watch 3000
```

### Example 4: Audit Port Usage

```bash
# Generate report for documentation
portdoctor report --json
```

### Example 5: Quick Cleanup

```bash
# Kill specific ports that are stuck
portdoctor 3000,5000,8080 --force --silent
```

## Log History

PortDoctor maintains a history of all port-clearing operations:

- **Windows**: `C:\Users\<username>\.portdoctor\history.log`
- **macOS/Linux**: `~/.portdoctor/history.log`

### Log Format

```
[11/6/2025, 2:30:45 PM] Killed PID 12345 on port 3000 (node)
[11/6/2025, 3:15:22 PM] Killed PID 67890 on port 8080 (java)
```

## How It Works

1. **Detection**: Uses platform-specific commands
   - Windows: `netstat -ano` + `tasklist`
   - macOS/Linux: `lsof -i`

2. **Termination**: Sends kill signals
   - Windows: `taskkill /F`
   - macOS/Linux: `kill -9`

3. **Logging**: Records actions to `~/.portdoctor/history.log`

## Requirements

- Node.js >= 18.0.0

## Use Cases

- Free up ports blocked by crashed development servers
- Quickly restart services during development
- Clean up ports before running tests
- Monitor and protect critical ports
- Automate port clearing in build scripts
- Troubleshoot port conflicts in CI/CD pipelines
- Generate port usage reports for auditing
- Batch cleanup of development environments

## Contributing

Contributions are welcome! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please read our [Contributing Guidelines](https://github.com/MaheshSharan/portdoctor/blob/main/CONTRIBUTING.md) for more details.

## Contributors

Thanks to all contributors who have helped make PortDoctor better!

<a href="https://github.com/MaheshSharan/portdoctor/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=MaheshSharan/portdoctor" />
</a>

## License

MIT © [Mahesh Sharan](https://github.com/MaheshSharan)

## Links

- [GitHub Repository](https://github.com/MaheshSharan/portdoctor)
- [npm Package](https://www.npmjs.com/package/portdoctor)
- [Report Issues](https://github.com/MaheshSharan/portdoctor/issues)
- [Changelog](https://github.com/MaheshSharan/portdoctor/releases)

## Support

If you find this tool helpful, please:
- ⭐ Star the repository on [GitHub](https://github.com/MaheshSharan/portdoctor)
- 🐛 Report bugs and request features via [Issues](https://github.com/MaheshSharan/portdoctor/issues)
- 📢 Share it with other developers
- 💬 Follow [@MaheshSharan](https://github.com/MaheshSharan) for updates
