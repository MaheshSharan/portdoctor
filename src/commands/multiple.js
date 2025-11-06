import chalk from "chalk";
import { startPortDoctor } from "../index.js";

/**
 * Handle killing multiple ports
 * @param {string[]} portList - Array of port numbers as strings
 * @param {{force?: boolean, silent?: boolean}} options - CLI options
 */
export async function handleMultiplePorts(portList, options) {
  const results = {
    successful: [],
    failed: [],
    free: []
  };

  console.log(chalk.cyan(`Processing ${portList.length} port(s)...\n`));

  for (const port of portList) {
    const portNum = parseInt(port, 10);
    
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      console.log(chalk.red(`Invalid port: ${port}`));
      results.failed.push(port);
      continue;
    }

    try {
      // Temporarily capture the result
      const { findProcessByPort } = await import("../core/finder.js");
      const { killProcess } = await import("../core/killer.js");
      const { logAction } = await import("../core/logger.js");

      const processInfo = await findProcessByPort(port);

      if (!processInfo) {
        console.log(chalk.gray(`Port ${port}: Already free`));
        results.free.push(port);
        continue;
      }

      console.log(chalk.yellow(`Port ${port}: PID ${processInfo.pid} (${processInfo.command})`));

      const killed = await killProcess(processInfo.pid);

      if (killed) {
        console.log(chalk.green(`Port ${port}: Successfully killed\n`));
        results.successful.push(port);
        if (!options.silent) {
          logAction(port, processInfo);
        }
      } else {
        console.log(chalk.red(`Port ${port}: Failed to kill\n`));
        results.failed.push(port);
      }
    } catch (error) {
      console.log(chalk.red(`Port ${port}: Error - ${error.message}\n`));
      results.failed.push(port);
    }
  }

  // Display summary
  console.log(chalk.bold("\nSummary:"));
  console.log(chalk.green(`  Successful: ${results.successful.length}`));
  console.log(chalk.gray(`  Already free: ${results.free.length}`));
  console.log(chalk.red(`  Failed: ${results.failed.length}`));
}
