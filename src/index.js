import chalk from "chalk";
import ora from "ora";
import inquirer from "inquirer";
import { findProcessByPort } from "./core/finder.js";
import { killProcess } from "./core/killer.js";
import { logAction } from "./core/logger.js";

/**
 * Main orchestration function for the PortDoctor CLI
 * @param {string} port - Port number to inspect or clear
 * @param {{force?: boolean, silent?: boolean}} options - CLI options
 */
export async function startPortDoctor(port, options) {
  // Start scanning with spinner
  const spinner = ora(`Scanning for process on port ${port}...`).start();

  // Find process using the port
  const processInfo = await findProcessByPort(port);
  
  // Stop spinner
  spinner.stop();

  // Handle case when port is free
  if (!processInfo) {
    console.log(chalk.green(`Port ${port} is already free.`));
    return;
  }

  // Display process information
  console.log(chalk.yellow(`Port ${port} is in use:`));
  console.log(`   PID: ${chalk.cyan(processInfo.pid)}`);
  console.log(`   Process: ${chalk.cyan(processInfo.command)}`);

  // Get confirmation unless force mode is enabled
  if (!options.force) {
    const { confirm } = await inquirer.prompt([
      {
        type: "confirm",
        name: "confirm",
        message: `Kill process ${processInfo.pid} (${processInfo.command})?`,
        default: false
      }
    ]);

    // Handle user cancellation
    if (!confirm) {
      console.log(chalk.gray("Operation cancelled."));
      return;
    }
  }

  // Attempt to kill the process
  const killed = await killProcess(processInfo.pid);

  // Display result
  if (killed) {
    console.log(chalk.green(`Successfully killed process ${processInfo.pid} on port ${port}.`));
    
    // Log action unless silent mode is enabled
    if (!options.silent) {
      logAction(port, processInfo);
    }
  } else {
    console.log(chalk.red(`Failed to kill process ${processInfo.pid}. Try running as admin.`));
  }
}
