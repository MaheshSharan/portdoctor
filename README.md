# PortDoctor

A smart, cross-platform CLI tool that detects and kills processes blocking your ports. Built for developers who need a quick, reliable way to free up ports during development.

## Features

- **Smart Detection** - Automatically finds processes using specific ports
- **Safe Termination** - Confirms before killing (unless forced)
- **Action Logging** - Keeps a history of all port-clearing operations
- **Beautiful Output** - Color-coded messages and animated spinners
- **Cross-Platform** - Works seamlessly on Windows, macOS, and Linux
- **Fast & Lightweight** - Minimal dependencies, maximum performance

## Installation

### Global Installation

```bash
npm install -g portdoctor
```

### Use with npx (No Installation Required)

```bash
npx portdoctor <port>
```

## Usage

### Basic Usage

```bash
# Check and kill process on port 3000
portdoctor 3000

# Use with npx
npx portdoctor 3000
```

### Force Mode (Skip Confirmation)

```bash
# Kill without confirmation prompt
portdoctor 3000 --force
portdoctor 3000 -f
```

### Silent Mode (No Logging)

```bash
# Kill without logging to history
portdoctor 3000 --silent
portdoctor 3000 -s
```

### Combined Options

```bash
# Force kill without logging
portdoctor 3000 --force --silent
portdoctor 3000 -f -s
```

## Examples

### Scenario 1: Port Already Free
```bash
$ portdoctor 3000
✅ Port 3000 is already free.
```

### Scenario 2: Process Found (With Confirmation)
```bash
$ portdoctor 3000
⚠️  Port 3000 is in use:
   PID: 12345
   Process: node
? Kill process 12345 (node)? (y/N) y
✅ Successfully killed process 12345 on port 3000.
🗒️  Logged to /Users/username/.portdoctor/history.log
```

### Scenario 3: Force Kill
```bash
$ portdoctor 8080 --force
⚠️  Port 8080 is in use:
   PID: 67890
   Process: java
✅ Successfully killed process 67890 on port 8080.
🗒️  Logged to /Users/username/.portdoctor/history.log
```

### Scenario 4: Permission Error
```bash
$ portdoctor 80 --force
⚠️  Port 80 is in use:
   PID: 1234
   Process: nginx
❌ Failed to kill process 1234. Try running as admin.
```

## Command Reference

```
portdoctor <port> [options]

Arguments:
  port                Port number to inspect or kill (1-65535)

Options:
  -f, --force        Force kill without confirmation
  -s, --silent       Silent mode (no logs)
  -V, --version      Output the version number
  -h, --help         Display help for command
```

## Log History

PortDoctor maintains a history of all port-clearing operations in:

- **Windows**: `C:\Users\<username>\.portdoctor\history.log`
- **macOS/Linux**: `~/.portdoctor/history.log`

### Log Format

```
[11/6/2025, 2:30:45 PM] Killed PID 12345 on port 3000 (node)
[11/6/2025, 3:15:22 PM] Killed PID 67890 on port 8080 (java)
```

## How It Works

1. **Detection**: Uses platform-specific commands to find processes
   - Windows: `netstat -ano` + `tasklist`
   - macOS/Linux: `lsof -i`

2. **Termination**: Sends kill signals using OS commands
   - Windows: `taskkill /F`
   - macOS/Linux: `kill -9`

3. **Logging**: Records actions to `~/.portdoctor/history.log`

## Requirements

- Node.js >= 18.0.0

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## License

MIT © [Mahesh Sharan](https://github.com/MaheshSharan)

## Links

- [GitHub Repository](https://github.com/MaheshSharan/portdoctor)
- [npm Package](https://www.npmjs.com/package/portdoctor)
- [Report Issues](https://github.com/MaheshSharan/portdoctor/issues)

## Use Cases

- Free up ports blocked by crashed development servers
- Quickly restart services during development
- Automate port clearing in build scripts
- Troubleshoot port conflicts in CI/CD pipelines
