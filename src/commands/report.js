import fs from "fs";
import chalk from "chalk";
import { getAllPortsInUse } from "../core/scanner.js";

/**
 * Generate a report of all ports in use
 * @param {{json?: boolean, csv?: boolean}} options - Export format options
 */
export async function generateReport(options) {
  console.log(chalk.cyan("Generating report...\n"));

  const ports = await getAllPortsInUse();

  if (ports.length === 0) {
    console.log(chalk.green("No ports currently in use."));
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0];

  if (options.json) {
    const filename = `portdoctor-report-${timestamp}.json`;
    const data = {
      timestamp: new Date().toISOString(),
      totalPorts: ports.length,
      ports: ports
    };

    fs.writeFileSync(filename, JSON.stringify(data, null, 2));
    console.log(chalk.green(`Report saved to ${filename}`));
  } else if (options.csv) {
    const filename = `portdoctor-report-${timestamp}.csv`;
    const header = "Port,PID,Process,Timestamp\n";
    const rows = ports
      .map((p) => `${p.port},${p.pid},${p.command},${new Date().toISOString()}`)
      .join("\n");

    fs.writeFileSync(filename, header + rows);
    console.log(chalk.green(`Report saved to ${filename}`));
  } else {
    console.log(chalk.yellow("Please specify a format: --json or --csv"));
    console.log(chalk.gray("Example: portdoctor report --json"));
  }
}
