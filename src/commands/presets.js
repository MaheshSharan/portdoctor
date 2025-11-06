import chalk from "chalk";
import { handleMultiplePorts } from "./multiple.js";

const DEV_PORTS = ["3000", "8080", "5000", "4200", "8000", "9000"];

/**
 * Kill common development ports
 * @param {{force?: boolean, silent?: boolean}} options - CLI options
 */
export async function killDevPorts(options) {
  console.log(chalk.cyan("Killing common development ports...\n"));
  console.log(chalk.gray(`Ports: ${DEV_PORTS.join(", ")}\n`));

  await handleMultiplePorts(DEV_PORTS, options);
}
