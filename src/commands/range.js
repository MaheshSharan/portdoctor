import chalk from "chalk";
import { findProcessByPort } from "../core/finder.js";
import { killProcess } from "../core/killer.js";
import { logAction } from "../core/logger.js";

/**
 * Handle killing a range of ports
 * @param {number} start - Start port number
 * @param {number} end - End port number
 * @param {{force?: boolean, silent?: boolean}} options - CLI options
 */
export async function handlePortRange(start, end, options) {
  const results = {
    successful: [],
    failed: [],
    free: []
  };

  const totalPorts = end - start + 1;
  console.log(chalk.cyan(`Processing port range ${start}-${end} (${totalPorts} ports)...\n`));

  for (let port = start; port <= end; port++) {
    try {
      const processInfo = await findProcessByPort(port.toString());

      if (!processInfo) {
        results.free.push(port);
        continue;
      }

      console.log(chalk.yellow(`Port ${port}: PID ${processInfo.pid} (${processInfo.command})`));

      const killed = await killProcess(processInfo.pid);

      if (killed) {
        console.log(chalk.green(`Port ${port}: Successfully killed`));
        results.successful.push(port);
        if (!options.silent) {
          logAction(port.toString(), processInfo);
        }
      } else {
        console.log(chalk.red(`Port ${port}: Failed to kill`));
        results.failed.push(port);
      }
    } catch (error) {
      results.failed.push(port);
    }
  }

  // Display summary
  console.log(chalk.bold("\nSummary:"));
  console.log(chalk.green(`  Successful: ${results.successful.length}`));
  console.log(chalk.gray(`  Already free: ${results.free.length}`));
  console.log(chalk.red(`  Failed: ${results.failed.length}`));
}
