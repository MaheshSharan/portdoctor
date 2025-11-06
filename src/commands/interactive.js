import chalk from "chalk";
import inquirer from "inquirer";
import { getAllPortsInUse } from "../core/scanner.js";
import { killProcess } from "../core/killer.js";
import { logAction } from "../core/logger.js";

/**
 * Interactive mode to select and kill ports
 * @param {{force?: boolean}} options - CLI options
 */
export async function interactiveMode(options) {
  console.log(chalk.cyan("Loading ports in use...\n"));

  const ports = await getAllPortsInUse();

  if (ports.length === 0) {
    console.log(chalk.green("No ports currently in use."));
    return;
  }

  // Create choices for inquirer
  const choices = ports.map((port) => ({
    name: `Port ${port.port} - PID ${port.pid} (${port.command})`,
    value: port,
    checked: false
  }));

  const { selectedPorts } = await inquirer.prompt([
    {
      type: "checkbox",
      name: "selectedPorts",
      message: "Select ports to kill:",
      choices: choices,
      pageSize: 15
    }
  ]);

  if (selectedPorts.length === 0) {
    console.log(chalk.gray("No ports selected."));
    return;
  }

  // Confirm if not in force mode
  if (!options.force) {
    const { confirm } = await inquirer.prompt([
      {
        type: "confirm",
        name: "confirm",
        message: `Kill ${selectedPorts.length} selected port(s)?`,
        default: false
      }
    ]);

    if (!confirm) {
      console.log(chalk.gray("Operation cancelled."));
      return;
    }
  }

  console.log(chalk.cyan(`\nKilling ${selectedPorts.length} port(s)...\n`));

  let successful = 0;
  let failed = 0;

  for (const port of selectedPorts) {
    const killed = await killProcess(port.pid);

    if (killed) {
      console.log(chalk.green(`Port ${port.port}: Successfully killed`));
      successful++;
      logAction(port.port, { pid: port.pid, command: port.command });
    } else {
      console.log(chalk.red(`Port ${port.port}: Failed to kill`));
      failed++;
    }
  }

  console.log(chalk.bold("\nSummary:"));
  console.log(chalk.green(`  Successful: ${successful}`));
  console.log(chalk.red(`  Failed: ${failed}`));
}
