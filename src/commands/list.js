import chalk from "chalk";
import { getAllPortsInUse } from "../core/scanner.js";

/**
 * List all ports currently in use
 */
export async function listAllPorts() {
  console.log(chalk.cyan("Scanning for ports in use...\n"));

  const ports = await getAllPortsInUse();

  if (ports.length === 0) {
    console.log(chalk.green("No ports currently in use."));
    return;
  }

  // Display header
  console.log(chalk.bold("PORT\tPID\tPROCESS"));
  console.log(chalk.gray("─".repeat(50)));

  // Display each port
  ports.forEach((port) => {
    console.log(`${chalk.cyan(port.port)}\t${chalk.yellow(port.pid)}\t${port.command}`);
  });

  console.log(chalk.gray("─".repeat(50)));
  console.log(chalk.green(`\nTotal: ${ports.length} port(s) in use`));
}
