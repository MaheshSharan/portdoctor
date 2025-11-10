import fs from "fs";
import chalk from "chalk";
import { getAllProcessesWithResources } from "./resource-monitor.js";
import { isSystemProcess } from "./safety-checker.js";

/**
 * Export process information to a file
 * @param {Object} options - Export options
 * @param {boolean} [options.json] - Export as JSON
 * @param {boolean} [options.csv] - Export as CSV
 * @param {string} [options.output] - Output filename (optional)
 * @param {boolean} [options.user] - Export only user processes
 * @returns {Promise<void>}
 */
export async function exportProcesses(options = {}) {
  // Validate options
  if (!options.json && !options.csv) {
    console.error(chalk.red("Error: Please specify export format (--json or --csv)"));
    console.log(chalk.gray("Example: portdoctor process export --json"));
    process.exit(1);
  }

  if (options.json && options.csv) {
    console.error(chalk.red("Error: Please specify only one format (--json or --csv)"));
    process.exit(1);
  }

  try {
    console.log(chalk.cyan("Collecting process information...\n"));

    // Get all processes
    let processes = await getAllProcessesWithResources();

    if (processes.length === 0) {
      console.log(chalk.yellow("No processes found to export."));
      return;
    }

    // Filter to user processes if requested
    if (options.user) {
      processes = processes.filter((proc) => {
        return !isSystemProcess({
          name: proc.name,
          pid: proc.pid,
          path: proc.path,
          user: proc.user
        });
      });

      if (processes.length === 0) {
        console.log(chalk.yellow("No user processes found to export."));
        return;
      }
    }

    // Generate timestamp for filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0];
    const timeStr = new Date().toISOString().replace(/[:.]/g, "-").split("T")[1].split(".")[0];

    // Determine filename
    let filename;
    if (options.output) {
      filename = options.output;
    } else if (options.json) {
      filename = `portdoctor-processes-${timestamp}-${timeStr}.json`;
    } else {
      filename = `portdoctor-processes-${timestamp}-${timeStr}.csv`;
    }

    // Export based on format
    if (options.json) {
      await exportAsJSON(processes, filename, options.user);
    } else {
      await exportAsCSV(processes, filename);
    }

    console.log(chalk.green(`\n✓ Successfully exported ${processes.length} process(es) to ${filename}`));
  } catch (error) {
    console.error(chalk.red("Error exporting processes:"), error.message);
    process.exit(1);
  }
}

/**
 * Export processes as JSON
 * @param {Array} processes - Array of process objects
 * @param {string} filename - Output filename
 * @param {boolean} userOnly - Whether only user processes are included
 */
async function exportAsJSON(processes, filename, userOnly = false) {
  try {
    const exportData = {
      timestamp: new Date().toISOString(),
      exportDate: new Date().toLocaleString(),
      totalProcesses: processes.length,
      filterApplied: userOnly ? "user-only" : "all",
      processes: processes.map((proc) => ({
        pid: proc.pid,
        name: proc.name,
        cpu: proc.cpu,
        memory: proc.memory,
        memoryMB: proc.memoryMB,
        user: proc.user,
        command: proc.command,
        path: proc.path,
        started: proc.started
      }))
    };

    // Write to file with pretty formatting
    fs.writeFileSync(filename, JSON.stringify(exportData, null, 2), "utf8");

    console.log(chalk.gray(`Format: JSON`));
    console.log(chalk.gray(`Size: ${(fs.statSync(filename).size / 1024).toFixed(2)} KB`));
  } catch (error) {
    throw new Error(`Failed to write JSON file: ${error.message}`);
  }
}

/**
 * Export processes as CSV
 * @param {Array} processes - Array of process objects
 * @param {string} filename - Output filename
 */
async function exportAsCSV(processes, filename) {
  try {
    // CSV header
    const header = "PID,Name,CPU %,Memory %,Memory MB,User,Command,Path,Started,Timestamp\n";

    // CSV rows
    const timestamp = new Date().toISOString();
    const rows = processes.map((proc) => {
      // Escape commas and quotes in fields
      const escapeCsvField = (field) => {
        if (field === null || field === undefined) return "";
        const str = String(field);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      return [
        proc.pid,
        escapeCsvField(proc.name),
        proc.cpu.toFixed(2),
        proc.memory.toFixed(2),
        proc.memoryMB.toFixed(2),
        escapeCsvField(proc.user),
        escapeCsvField(proc.command),
        escapeCsvField(proc.path),
        escapeCsvField(proc.started),
        timestamp
      ].join(",");
    }).join("\n");

    // Write to file
    fs.writeFileSync(filename, header + rows, "utf8");

    console.log(chalk.gray(`Format: CSV`));
    console.log(chalk.gray(`Size: ${(fs.statSync(filename).size / 1024).toFixed(2)} KB`));
  } catch (error) {
    throw new Error(`Failed to write CSV file: ${error.message}`);
  }
}

/**
 * Export process tree as JSON
 * @param {string} pid - Root process ID
 * @param {string} filename - Output filename
 * @returns {Promise<void>}
 */
export async function exportProcessTree(pid, filename) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    throw new Error("Invalid PID: must be a positive integer");
  }

  try {
    const { getProcessHierarchy } = await import("./process-tree.js");
    const hierarchy = await getProcessHierarchy(pid);

    const exportData = {
      timestamp: new Date().toISOString(),
      rootPid: pid,
      ancestors: hierarchy.ancestors,
      descendants: hierarchy.descendants,
      totalDescendants: hierarchy.descendants.length
    };

    fs.writeFileSync(filename, JSON.stringify(exportData, null, 2), "utf8");

    console.log(chalk.green(`✓ Exported process tree to ${filename}`));
  } catch (error) {
    throw new Error(`Failed to export process tree: ${error.message}`);
  }
}

/**
 * Export system snapshot with processes and resources
 * @param {string} filename - Output filename
 * @returns {Promise<void>}
 */
export async function exportSystemSnapshot(filename) {
  try {
    console.log(chalk.cyan("Creating system snapshot...\n"));

    const { getSystemResources } = await import("./resource-monitor.js");
    const { getProcessCounts } = await import("./process-list.js");

    // Get system resources
    const systemResources = await getSystemResources();

    // Get process counts
    const processCounts = await getProcessCounts();

    // Get all processes
    const processes = await getAllProcessesWithResources();

    // Create snapshot
    const snapshot = {
      timestamp: new Date().toISOString(),
      exportDate: new Date().toLocaleString(),
      system: {
        cpu: systemResources.totalCPU,
        memory: {
          total: systemResources.totalMemory,
          used: systemResources.usedMemory,
          available: systemResources.availableMemory,
          percent: systemResources.memoryPercent
        },
        uptime: systemResources.uptime
      },
      processSummary: {
        total: processCounts.total,
        user: processCounts.user,
        system: processCounts.system
      },
      processes: processes.map((proc) => ({
        pid: proc.pid,
        name: proc.name,
        cpu: proc.cpu,
        memory: proc.memory,
        memoryMB: proc.memoryMB,
        user: proc.user
      }))
    };

    // Write to file
    fs.writeFileSync(filename, JSON.stringify(snapshot, null, 2), "utf8");

    console.log(chalk.green(`✓ System snapshot saved to ${filename}`));
    console.log(chalk.gray(`Processes: ${processCounts.total} (${processCounts.user} user, ${processCounts.system} system)`));
    console.log(chalk.gray(`Size: ${(fs.statSync(filename).size / 1024).toFixed(2)} KB`));
  } catch (error) {
    throw new Error(`Failed to create system snapshot: ${error.message}`);
  }
}
