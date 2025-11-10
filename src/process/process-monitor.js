import chalk from "chalk";
import { getAllProcessesWithResources, getSystemResources, clearCache } from "./resource-monitor.js";
import { formatCPU, formatMemory, formatProcessName, createSeparator } from "../utils/table-formatter.js";

/**
 * Monitor processes in real-time with auto-refresh
 * @param {Object} options - Monitor options
 * @param {number} [options.interval=2000] - Refresh interval in milliseconds
 * @param {number} [options.top=10] - Number of top processes to show
 * @returns {Promise<void>}
 */
export async function monitorProcesses(options = {}) {
  const interval = options.interval || 2000; // 2 seconds default
  const topCount = options.top || 10;

  // Validate options
  if (typeof interval !== "number" || interval < 1000) {
    console.error(chalk.red("Error: Interval must be at least 1000ms (1 second)"));
    process.exit(1);
  }

  if (typeof topCount !== "number" || topCount < 1) {
    console.error(chalk.red("Error: Top count must be at least 1"));
    process.exit(1);
  }

  console.log(chalk.cyan("Starting process monitor..."));
  console.log(chalk.gray(`Refresh interval: ${interval}ms | Top processes: ${topCount}`));
  console.log(chalk.gray("Press Ctrl+C to stop\n"));

  // Set up Ctrl+C handler
  let isRunning = true;
  process.on("SIGINT", () => {
    isRunning = false;
    console.log(chalk.cyan("\n\nMonitor stopped."));
    process.exit(0);
  });

  // Initial display
  await displayMonitorScreen(topCount);

  // Set up refresh interval
  const refreshInterval = setInterval(async () => {
    if (!isRunning) {
      clearInterval(refreshInterval);
      return;
    }

    try {
      // Clear cache to get fresh data
      clearCache();

      // Clear screen and move cursor to top
      process.stdout.write("\x1B[2J\x1B[0f");

      // Display updated screen
      await displayMonitorScreen(topCount);
    } catch (error) {
      console.error(chalk.red("Error refreshing monitor:"), error.message);
    }
  }, interval);

  // Keep process alive
  await new Promise(() => {});
}

/**
 * Display the monitor screen with system and process information
 * @param {number} topCount - Number of top processes to show
 */
async function displayMonitorScreen(topCount) {
  try {
    const timestamp = new Date().toLocaleTimeString();

    // Get system resources
    const systemResources = await getSystemResources();

    // Get all processes
    const processes = await getAllProcessesWithResources();

    // Sort by CPU usage
    const topCPU = [...processes]
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, topCount);

    // Sort by memory usage
    const topMemory = [...processes]
      .sort((a, b) => b.memoryMB - a.memoryMB)
      .slice(0, topCount);

    // Display header
    console.log(chalk.bold.cyan(`PortDoctor Process Monitor - ${timestamp}`));
    console.log(createSeparator(80));

    // Display system overview
    displaySystemOverview(systemResources, processes.length);

    console.log();

    // Display top CPU processes
    console.log(chalk.bold.yellow(`Top ${topCount} Processes by CPU:`));
    displayProcessList(topCPU, "cpu");

    console.log();

    // Display top memory processes
    console.log(chalk.bold.yellow(`Top ${topCount} Processes by Memory:`));
    displayProcessList(topMemory, "memory");

    console.log();
    console.log(chalk.gray("Press Ctrl+C to exit"));
  } catch (error) {
    console.error(chalk.red("Error displaying monitor screen:"), error.message);
  }
}

/**
 * Display system overview section
 * @param {Object} systemResources - System resource data
 * @param {number} processCount - Total process count
 */
function displaySystemOverview(systemResources, processCount) {
  const cpuBar = createResourceBar(systemResources.totalCPU, 30);
  const memoryBar = createResourceBar(systemResources.memoryPercent, 30);

  console.log(chalk.bold("\nSystem Overview:"));
  console.log(`  CPU Usage:    ${cpuBar} ${formatCPU(systemResources.totalCPU)}`);
  console.log(`  Memory:       ${memoryBar} ${formatMemory(systemResources.usedMemory)} / ${formatMemory(systemResources.totalMemory)}`);
  console.log(`  Available:    ${formatMemory(systemResources.availableMemory)}`);
  console.log(`  Processes:    ${chalk.cyan(processCount)}`);
  console.log(`  Uptime:       ${systemResources.uptime}`);
}

/**
 * Display a list of processes
 * @param {Array} processes - Array of process objects
 * @param {string} sortBy - What the list is sorted by ('cpu' or 'memory')
 */
function displayProcessList(processes, sortBy) {
  if (processes.length === 0) {
    console.log(chalk.gray("  No processes to display"));
    return;
  }

  // Header
  const header = `  ${"PID".padEnd(8)}${"PROCESS".padEnd(25)}${"CPU %".padStart(8)}${"MEMORY".padStart(12)}`;
  console.log(chalk.gray(header));
  console.log(chalk.gray("  " + "─".repeat(53)));

  // Process rows
  processes.forEach((proc) => {
    const pid = proc.pid.padEnd(8);
    const name = formatProcessName(proc.name, 25).padEnd(25);
    const cpu = formatCPU(proc.cpu).padStart(8);
    const memory = formatMemory(proc.memoryMB, proc.memory).padStart(12);

    // Highlight the sorted column
    if (sortBy === "cpu" && proc.cpu > 50) {
      console.log(`  ${chalk.cyan(pid)}${name}${chalk.bold(cpu)}${memory}`);
    } else if (sortBy === "memory" && proc.memory > 50) {
      console.log(`  ${chalk.cyan(pid)}${name}${cpu}${chalk.bold(memory)}`);
    } else {
      console.log(`  ${chalk.cyan(pid)}${name}${cpu}${memory}`);
    }
  });
}

/**
 * Create a simple resource bar for display
 * @param {number} percentage - Percentage value (0-100)
 * @param {number} width - Width of the bar
 * @returns {string} Formatted bar
 */
function createResourceBar(percentage, width) {
  if (typeof percentage !== "number" || isNaN(percentage)) {
    return chalk.gray("░".repeat(width));
  }

  const clampedPercent = Math.max(0, Math.min(100, percentage));
  const filledWidth = Math.round((clampedPercent / 100) * width);
  const emptyWidth = width - filledWidth;

  // Determine color
  let color = chalk.green;
  if (clampedPercent > 80) {
    color = chalk.red;
  } else if (clampedPercent > 50) {
    color = chalk.yellow;
  }

  const filled = color("█".repeat(filledWidth));
  const empty = chalk.gray("░".repeat(emptyWidth));

  return `${filled}${empty}`;
}

/**
 * Monitor a specific process by PID
 * @param {string} pid - Process ID to monitor
 * @param {number} interval - Refresh interval in milliseconds
 * @returns {Promise<void>}
 */
export async function monitorSpecificProcess(pid, interval = 2000) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    console.error(chalk.red("Error: Invalid PID"));
    process.exit(1);
  }

  console.log(chalk.cyan(`Monitoring process ${pid}...`));
  console.log(chalk.gray("Press Ctrl+C to stop\n"));

  let isRunning = true;
  process.on("SIGINT", () => {
    isRunning = false;
    console.log(chalk.cyan("\n\nMonitor stopped."));
    process.exit(0);
  });

  // Import here to avoid circular dependency
  const { getProcessInfo } = await import("./process-info.js");

  const refreshInterval = setInterval(async () => {
    if (!isRunning) {
      clearInterval(refreshInterval);
      return;
    }

    try {
      clearCache();
      process.stdout.write("\x1B[2J\x1B[0f");

      const timestamp = new Date().toLocaleTimeString();
      console.log(chalk.bold.cyan(`Process Monitor - PID ${pid} - ${timestamp}`));
      console.log(createSeparator(60));

      const processInfo = await getProcessInfo(pid);

      if (!processInfo) {
        console.log(chalk.red(`\nProcess ${pid} not found. It may have terminated.`));
        clearInterval(refreshInterval);
        process.exit(0);
        return;
      }

      console.log(chalk.bold(`\nProcess: ${processInfo.name}`));
      console.log(`PID:     ${chalk.cyan(processInfo.pid)}`);
      console.log(`CPU:     ${formatCPU(processInfo.cpu)}`);
      console.log(`Memory:  ${formatMemory(processInfo.memoryMB, processInfo.memory)}`);
      console.log(`Uptime:  ${processInfo.uptime}`);

      if (processInfo.ports && processInfo.ports.length > 0) {
        console.log(`Ports:   ${chalk.cyan(processInfo.ports.join(", "))}`);
      }

      console.log(chalk.gray("\nPress Ctrl+C to exit"));
    } catch (error) {
      console.error(chalk.red("Error monitoring process:"), error.message);
    }
  }, interval);

  await new Promise(() => {});
}
