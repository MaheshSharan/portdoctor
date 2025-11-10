import chalk from "chalk";
import { getAllProcessesWithResources } from "./resource-monitor.js";
import { isSystemProcess } from "./safety-checker.js";
import { formatTable, formatCPU, formatMemory, formatProcessName } from "../utils/table-formatter.js";

/**
 * List all processes with resource usage
 * @param {Object} options - List options
 * @param {boolean} [options.user] - Show only user processes (filter out system)
 * @param {string} [options.sort] - Sort by: 'cpu', 'memory', 'gpu', 'name', 'pid'
 * @param {number} [options.top] - Limit to top N processes
 * @param {string} [options.filter] - Filter by process name pattern
 * @returns {Promise<void>}
 */
export async function listProcesses(options = {}) {
  try {
    console.log(chalk.cyan("Scanning for processes...\n"));

    // Get all processes with resources
    let processes = await getAllProcessesWithResources();

    if (processes.length === 0) {
      console.log(chalk.yellow("No processes found."));
      return;
    }

    // Filter to user processes only if requested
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
        console.log(chalk.yellow("No user processes found."));
        return;
      }
    }

    // Apply name filter if provided
    if (options.filter) {
      const filterLower = options.filter.toLowerCase();
      processes = processes.filter((proc) => 
        proc.name.toLowerCase().includes(filterLower) ||
        proc.command.toLowerCase().includes(filterLower)
      );

      if (processes.length === 0) {
        console.log(chalk.yellow(`No processes matching "${options.filter}" found.`));
        return;
      }
    }

    // Sort processes
    const sortBy = options.sort || "cpu";
    processes = sortProcesses(processes, sortBy);

    // Limit to top N if specified
    if (options.top && options.top > 0) {
      processes = processes.slice(0, options.top);
    }

    // Format and display table
    displayProcessTable(processes, options);

    // Display summary
    const totalCount = processes.length;
    const filterInfo = options.user ? " user" : "";
    const sortInfo = sortBy !== "cpu" ? ` (sorted by ${sortBy})` : "";
    
    console.log(chalk.green(`\nTotal: ${totalCount}${filterInfo} process(es)${sortInfo}`));

  } catch (error) {
    console.error(chalk.red("Error listing processes:"), error.message);
    process.exit(1);
  }
}

/**
 * Sort processes by specified criteria
 * @param {Array} processes - Array of process objects
 * @param {string} sortBy - Sort criteria
 * @returns {Array} Sorted processes
 */
function sortProcesses(processes, sortBy) {
  const validSortOptions = ["cpu", "memory", "gpu", "name", "pid"];
  
  if (!validSortOptions.includes(sortBy)) {
    console.warn(chalk.yellow(`Invalid sort option "${sortBy}". Using "cpu" instead.`));
    sortBy = "cpu";
  }

  return processes.sort((a, b) => {
    switch (sortBy) {
      case "cpu":
        return b.cpu - a.cpu; // Descending

      case "memory":
        return b.memoryMB - a.memoryMB; // Descending

      case "gpu":
        // GPU might be null, handle gracefully
        const aGpu = a.gpu || 0;
        const bGpu = b.gpu || 0;
        return bGpu - aGpu; // Descending

      case "name":
        return a.name.localeCompare(b.name); // Ascending

      case "pid":
        return parseInt(a.pid) - parseInt(b.pid); // Ascending

      default:
        return b.cpu - a.cpu;
    }
  });
}

/**
 * Display processes in a formatted table
 * @param {Array} processes - Array of process objects
 * @param {Object} options - Display options
 */
function displayProcessTable(processes, options) {
  // Define columns
  const columns = [
    {
      key: "pid",
      header: "PID",
      width: 8,
      align: "right",
      format: (pid) => chalk.cyan(pid)
    },
    {
      key: "name",
      header: "PROCESS",
      width: 25,
      format: (name) => formatProcessName(name, 25)
    },
    {
      key: "cpu",
      header: "CPU %",
      width: 8,
      align: "right",
      format: (cpu) => formatCPU(cpu)
    },
    {
      key: "memoryMB",
      header: "MEMORY",
      width: 12,
      align: "right",
      format: (memoryMB, row) => formatMemory(memoryMB, row.memory)
    },
    {
      key: "user",
      header: "USER",
      width: 15,
      format: (user) => {
        if (!user || user === "Unknown") {
          return chalk.gray("Unknown");
        }
        // Truncate long usernames
        if (user.length > 15) {
          return user.substring(0, 12) + "...";
        }
        return user;
      }
    }
  ];

  // Add uptime column if we have the data
  if (processes.some((p) => p.started)) {
    columns.push({
      key: "started",
      header: "UPTIME",
      width: 10,
      format: (started) => {
        if (!started) return chalk.gray("N/A");
        
        try {
          const startTime = typeof started === "string" ? new Date(started).getTime() : started;
          const uptimeMs = Date.now() - startTime;
          
          if (uptimeMs < 0) return chalk.gray("N/A");
          
          const hours = Math.floor(uptimeMs / (1000 * 60 * 60));
          const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
          
          if (hours > 24) {
            const days = Math.floor(hours / 24);
            return `${days}d ${hours % 24}h`;
          }
          if (hours > 0) {
            return `${hours}h ${minutes}m`;
          }
          return `${minutes}m`;
        } catch (error) {
          return chalk.gray("N/A");
        }
      }
    });
  }

  // Format and display table
  const table = formatTable(processes, columns);
  console.log(table);
}

/**
 * Get process count by type
 * @returns {Promise<{total: number, user: number, system: number}>}
 */
export async function getProcessCounts() {
  try {
    const processes = await getAllProcessesWithResources();
    
    const systemCount = processes.filter((proc) => 
      isSystemProcess({
        name: proc.name,
        pid: proc.pid,
        path: proc.path,
        user: proc.user
      })
    ).length;

    return {
      total: processes.length,
      user: processes.length - systemCount,
      system: systemCount
    };
  } catch (error) {
    console.error("Error getting process counts:", error.message);
    return { total: 0, user: 0, system: 0 };
  }
}
