#!/usr/bin/env node

import { Command } from "commander";
import { startPortDoctor } from "../src/index.js";
import { listAllPorts } from "../src/commands/list.js";
import { interactiveMode } from "../src/commands/interactive.js";
import { watchPort } from "../src/commands/watch.js";
import { showPortInfo } from "../src/commands/info.js";
import { generateReport } from "../src/commands/report.js";
import { killDevPorts } from "../src/commands/presets.js";

const program = new Command();

program
  .name("portdoctor")
  .description("Powerful CLI tool for port and process management with advanced task manager capabilities.")
  .version("3.0.0");

// Main command - kill single port, multiple ports, or port range
program
  .argument("[ports]", "Port number, comma-separated ports (3000,8080), or range (3000-3010)")
  .option("-f, --force", "Force kill without confirmation")
  .option("-s, --silent", "Silent mode (no logs)")
  .action(async (ports, options) => {
    if (!ports) {
      program.help();
      return;
    }

    try {
      // Check if it's a range (e.g., 3000-3010)
      if (ports.includes("-") && !ports.startsWith("-")) {
        const [start, end] = ports.split("-").map((p) => parseInt(p.trim(), 10));
        if (isNaN(start) || isNaN(end) || start < 1 || end > 65535 || start >= end) {
          console.error("Error: Invalid port range. Use format: start-end (e.g., 3000-3010)");
          process.exit(1);
        }
        
        const { handlePortRange } = await import("../src/commands/range.js");
        await handlePortRange(start, end, options);
        return;
      }

      // Check if it's multiple ports (e.g., 3000,8080,5000)
      if (ports.includes(",")) {
        const portList = ports.split(",").map((p) => p.trim());
        const { handleMultiplePorts } = await import("../src/commands/multiple.js");
        await handleMultiplePorts(portList, options);
        return;
      }

      // Single port
      const portNum = parseInt(ports, 10);
      if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
        console.error("Error: Port must be a number between 1 and 65535");
        process.exit(1);
      }

      await startPortDoctor(ports, options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// List command - show all ports in use
program
  .command("list")
  .description("List all ports currently in use")
  .action(async () => {
    try {
      await listAllPorts();
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Interactive command - select ports to kill
program
  .command("interactive")
  .description("Interactive mode to select and kill ports")
  .option("-f, --force", "Force kill without confirmation")
  .action(async (options) => {
    try {
      await interactiveMode(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Watch command - continuously monitor a port
program
  .command("watch <port>")
  .description("Watch a port and auto-kill any process that uses it")
  .action(async (port) => {
    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      console.error("Error: Port must be a number between 1 and 65535");
      process.exit(1);
    }

    try {
      await watchPort(port);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Info command - show detailed process information
program
  .command("info <port>")
  .description("Show detailed information about the process using a port")
  .action(async (port) => {
    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      console.error("Error: Port must be a number between 1 and 65535");
      process.exit(1);
    }

    try {
      await showPortInfo(port);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Report command - export port information
program
  .command("report")
  .description("Generate a report of all ports in use")
  .option("--json", "Export as JSON")
  .option("--csv", "Export as CSV")
  .action(async (options) => {
    try {
      await generateReport(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Dev preset command - kill common development ports
program
  .command("dev")
  .description("Kill common development ports (3000, 8080, 5000, 4200, 8000, 9000)")
  .option("-f, --force", "Force kill without confirmation")
  .action(async (options) => {
    try {
      await killDevPorts(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// ============================================================================
// PROCESS MANAGEMENT COMMANDS
// ============================================================================

// Process list command - show all processes with resources
program
  .command("ps-list")
  .alias("ps")
  .description("List all processes with resource usage")
  .option("--user", "Show only user processes (exclude system)")
  .option("--sort <type>", "Sort by: cpu, memory, gpu, name, pid (default: cpu)")
  .option("--top <n>", "Show only top N processes", parseInt)
  .option("--filter <pattern>", "Filter by process name pattern")
  .action(async (options) => {
    try {
      const { listProcesses } = await import("../src/process/process-list.js");
      await listProcesses(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process info command - show detailed process information
program
  .command("ps-info <pid>")
  .description("Show detailed information about a specific process")
  .action(async (pid) => {
    try {
      const { showProcessInfo } = await import("../src/process/process-info.js");
      await showProcessInfo(pid);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process kill command - kill a specific process
program
  .command("ps-kill <pid>")
  .description("Kill a specific process by PID")
  .option("-f, --force", "Skip confirmation (still checks safety)")
  .action(async (pid, options) => {
    try {
      const { killProcessSafe } = await import("../src/process/process-killer.js");
      const chalk = (await import("chalk")).default;
      
      const result = await killProcessSafe(pid, options.force);
      
      if (result.success) {
        console.log(chalk.green(`Successfully killed process ${pid}`));
      } else {
        console.log(chalk.red(`Failed to kill process ${pid}: ${result.reason}`));
        process.exit(1);
      }
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process kill high-usage command
program
  .command("ps-kill-high")
  .description("Kill processes using high CPU or memory")
  .option("--cpu <threshold>", "CPU threshold percentage (default: 50)", parseFloat)
  .option("--memory <threshold>", "Memory threshold in MB (default: 1024)", parseFloat)
  .option("--exclude <pattern>", "Exclude processes matching pattern (supports wildcards)")
  .option("-f, --force", "Skip confirmation")
  .action(async (options) => {
    try {
      const { killHighUsageProcesses, displayKillSummary } = await import("../src/process/process-killer.js");
      
      const results = await killHighUsageProcesses({
        cpuThreshold: options.cpu,
        memoryThreshold: options.memory,
        exclude: options.exclude,
        force: options.force
      });
      
      displayKillSummary(results);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process kill by name command
program
  .command("ps-kill-name <pattern>")
  .description("Kill processes matching a name pattern (supports wildcards)")
  .option("--exclude <pattern>", "Exclude processes matching pattern (supports wildcards)")
  .option("-f, --force", "Skip confirmation")
  .action(async (pattern, options) => {
    try {
      const { killProcessByName, displayKillSummary } = await import("../src/process/process-killer.js");
      
      const results = await killProcessByName(pattern, options.force, options.exclude);
      displayKillSummary(results);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process monitor command - real-time monitoring
program
  .command("ps-monitor")
  .alias("monitor")
  .description("Monitor processes in real-time")
  .option("--interval <ms>", "Refresh interval in milliseconds (default: 2000)", parseInt)
  .option("--top <n>", "Number of top processes to show (default: 10)", parseInt)
  .action(async (options) => {
    try {
      const { monitorProcesses } = await import("../src/process/process-monitor.js");
      await monitorProcesses(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process tree command - show process hierarchy
program
  .command("ps-tree")
  .alias("tree")
  .description("Show process tree hierarchy")
  .option("--user", "Show only user processes")
  .option("--pid <pid>", "Highlight specific process")
  .action(async (options) => {
    try {
      const { showProcessTree } = await import("../src/process/process-tree.js");
      await showProcessTree(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

// Process export command - export process information
program
  .command("ps-export")
  .description("Export process information to a file")
  .option("--json", "Export as JSON")
  .option("--csv", "Export as CSV")
  .option("--output <filename>", "Output filename")
  .option("--user", "Export only user processes")
  .action(async (options) => {
    try {
      const { exportProcesses } = await import("../src/process/process-export.js");
      await exportProcesses(options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

program.parse();
