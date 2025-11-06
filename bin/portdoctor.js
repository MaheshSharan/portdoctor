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
  .description("Diagnose and kill processes blocking your ports.")
  .version("2.0.0");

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

program.parse();
