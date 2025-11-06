#!/usr/bin/env node

import { Command } from "commander";
import { startPortDoctor } from "../src/index.js";

const program = new Command();

program
  .name("portdoctor")
  .description("Diagnose and kill processes blocking your ports.")
  .version("1.0.0")
  .argument("<port>", "Port number to inspect or kill")
  .option("-f, --force", "Force kill without confirmation")
  .option("-s, --silent", "Silent mode (no logs)")
  .action(async (port, options) => {
    // Validate port number
    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      console.error("Error: Port must be a number between 1 and 65535");
      process.exit(1);
    }

    try {
      await startPortDoctor(port, options);
    } catch (error) {
      console.error("An unexpected error occurred:", error.message);
      process.exit(1);
    }
  });

program.parse();
