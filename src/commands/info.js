import chalk from "chalk";
import { findProcessByPort } from "../core/finder.js";
import { getProcessDetails } from "../core/details.js";

/**
 * Show detailed information about a process using a port
 * @param {string} port - Port number
 */
export async function showPortInfo(port) {
  console.log(chalk.cyan(`Checking port ${port}...\n`));

  const processInfo = await findProcessByPort(port);

  if (!processInfo) {
    console.log(chalk.green(`Port ${port} is free.`));
    return;
  }

  console.log(chalk.bold("Process Information:"));
  console.log(chalk.gray("─".repeat(50)));
  console.log(`${chalk.bold("Port:")}         ${chalk.cyan(port)}`);
  console.log(`${chalk.bold("PID:")}          ${chalk.yellow(processInfo.pid)}`);
  console.log(`${chalk.bold("Process:")}      ${processInfo.command}`);

  // Get additional details
  const details = await getProcessDetails(processInfo.pid);

  if (details) {
    if (details.commandLine) {
      console.log(`${chalk.bold("Command:")}      ${details.commandLine}`);
    }
    if (details.memory) {
      console.log(`${chalk.bold("Memory:")}       ${details.memory}`);
    }
    if (details.startTime) {
      console.log(`${chalk.bold("Started:")}      ${details.startTime}`);
    }
  }

  console.log(chalk.gray("─".repeat(50)));
}
