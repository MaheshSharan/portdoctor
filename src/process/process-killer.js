import chalk from "chalk";
import { execa } from "execa";
import { getPlatform, getKillCommand } from "../utils/platform.js";
import { canKillProcess, matchesSystemPattern } from "./safety-checker.js";
import { getAllProcessesWithResources, getProcessResources } from "./resource-monitor.js";
import { getProcessInfo } from "./process-info.js";
import { logAction } from "../core/logger.js";

/**
 * Safely kill a process by PID with validation
 * @param {string} pid - Process ID
 * @param {boolean} force - Skip confirmation (but still check safety)
 * @returns {Promise<{success: boolean, reason?: string}>}
 */
export async function killProcessSafe(pid, force = false) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    return {
      success: false,
      reason: "Invalid PID: must be a positive integer"
    };
  }

  try {
    // Get process information
    const processInfo = await getProcessInfo(pid);

    if (!processInfo) {
      return {
        success: false,
        reason: `Process with PID ${pid} not found`
      };
    }

    // Always run safety check - even with force flag
    const safetyCheck = canKillProcess({
      name: processInfo.name,
      pid: processInfo.pid,
      path: processInfo.path,
      user: processInfo.user
    });

    if (!safetyCheck.safe) {
      return {
        success: false,
        reason: safetyCheck.reason || "Process is protected and cannot be killed"
      };
    }

    // Execute kill command
    const command = getKillCommand(pid);
    await execa(command, { shell: true });

    // Log the kill action with resource usage
    logKillAction(pid, processInfo);

    return {
      success: true
    };
  } catch (error) {
    console.error(`Error killing process ${pid}:`, error.message);
    return {
      success: false,
      reason: error.message.includes("Access is denied") || error.message.includes("permission")
        ? "Permission denied. Try running as administrator."
        : "Failed to kill process"
    };
  }
}

/**
 * Kill processes using more than specified resource thresholds
 * @param {Object} options - Kill options
 * @param {number} [options.cpuThreshold=50] - CPU percentage threshold
 * @param {number} [options.memoryThreshold=1024] - Memory threshold in MB
 * @param {boolean} [options.force=false] - Skip confirmation
 * @param {string|Array<string>} [options.exclude] - Process name(s) to exclude
 * @returns {Promise<{killed: Array, failed: Array, skipped: Array}>}
 */
export async function killHighUsageProcesses(options = {}) {
  const cpuThreshold = options.cpuThreshold || 50;
  const memoryThreshold = options.memoryThreshold || 1024; // 1GB default
  const force = options.force || false;
  const exclude = options.exclude ? (Array.isArray(options.exclude) ? options.exclude : [options.exclude]) : [];

  // Validate thresholds
  if (typeof cpuThreshold !== "number" || cpuThreshold < 0 || cpuThreshold > 100) {
    throw new Error("CPU threshold must be between 0 and 100");
  }

  if (typeof memoryThreshold !== "number" || memoryThreshold < 0) {
    throw new Error("Memory threshold must be a positive number");
  }

  const results = {
    killed: [],
    failed: [],
    skipped: []
  };

  try {
    // Get current process and parent PIDs to protect
    const protectedPids = getProtectedPids();

    // Get all processes
    const processes = await getAllProcessesWithResources();

    // Filter high-usage processes
    let highUsageProcesses = processes.filter((proc) => 
      proc.cpu > cpuThreshold || proc.memoryMB > memoryThreshold
    );

    // Apply exclusions
    if (exclude.length > 0) {
      highUsageProcesses = highUsageProcesses.filter((proc) => {
        const isExcluded = exclude.some((pattern) => {
          const regex = new RegExp(`^${pattern.replace(/\*/g, ".*").replace(/\?/g, ".")}$`, "i");
          return regex.test(proc.name);
        });
        return !isExcluded;
      });
    }

    if (highUsageProcesses.length === 0) {
      console.log(chalk.green("No high-usage processes found."));
      return results;
    }

    console.log(chalk.yellow(`Found ${highUsageProcesses.length} high-usage process(es):\n`));

    // Display and kill each process
    for (const proc of highUsageProcesses) {
      // Check if this is a protected PID
      if (protectedPids.includes(proc.pid)) {
        console.log(chalk.yellow(`PID ${proc.pid} (${proc.name})`));
        console.log(chalk.gray(`  Skipped: Currently running CLI or parent process\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: "Currently running CLI or parent process"
        });
        continue;
      }

      const reason = proc.cpu > cpuThreshold 
        ? `CPU: ${proc.cpu.toFixed(1)}%` 
        : `Memory: ${proc.memoryMB.toFixed(0)} MB`;

      console.log(chalk.yellow(`PID ${proc.pid} (${proc.name}) - ${reason}`));

      // Check safety
      const safetyCheck = canKillProcess({
        name: proc.name,
        pid: proc.pid,
        path: proc.path,
        user: proc.user
      });

      if (!safetyCheck.safe) {
        console.log(chalk.gray(`  Skipped: ${safetyCheck.reason}\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: safetyCheck.reason
        });
        continue;
      }

      // Kill the process
      const killResult = await killProcessSafe(proc.pid, force);

      if (killResult.success) {
        console.log(chalk.green(`  Killed successfully\n`));
        results.killed.push({
          pid: proc.pid,
          name: proc.name,
          cpu: proc.cpu,
          memory: proc.memoryMB
        });
      } else {
        console.log(chalk.red(`  Failed: ${killResult.reason}\n`));
        results.failed.push({
          pid: proc.pid,
          name: proc.name,
          reason: killResult.reason
        });
      }
    }

    return results;
  } catch (error) {
    console.error(chalk.red("Error killing high-usage processes:"), error.message);
    return results;
  }
}

/**
 * Kill processes matching a name pattern
 * @param {string} pattern - Process name pattern (supports wildcards)
 * @param {boolean} force - Skip confirmation
 * @param {string|Array<string>} exclude - Process name(s) to exclude
 * @returns {Promise<{killed: Array, failed: Array, skipped: Array}>}
 */
export async function killProcessByName(pattern, force = false, exclude = []) {
  // Validate pattern
  if (!pattern || typeof pattern !== "string" || pattern.trim() === "") {
    throw new Error("Pattern must be a non-empty string");
  }

  const excludeList = Array.isArray(exclude) ? exclude : (exclude ? [exclude] : []);

  const results = {
    killed: [],
    failed: [],
    skipped: []
  };

  try {
    // Get current process and parent PIDs to protect
    const protectedPids = getProtectedPids();

    // Get all processes
    const processes = await getAllProcessesWithResources();

    // Convert wildcard pattern to regex
    const regexPattern = pattern
      .replace(/\*/g, ".*")
      .replace(/\?/g, ".");
    
    const regex = new RegExp(`^${regexPattern}$`, "i");

    // Filter matching processes
    let matchingProcesses = processes.filter((proc) => 
      regex.test(proc.name) || regex.test(proc.command)
    );

    // Apply exclusions
    if (excludeList.length > 0) {
      matchingProcesses = matchingProcesses.filter((proc) => {
        const isExcluded = excludeList.some((excludePattern) => {
          const excludeRegex = new RegExp(`^${excludePattern.replace(/\*/g, ".*").replace(/\?/g, ".")}$`, "i");
          return excludeRegex.test(proc.name);
        });
        return !isExcluded;
      });
    }

    if (matchingProcesses.length === 0) {
      console.log(chalk.yellow(`No processes matching "${pattern}" found.`));
      return results;
    }

    console.log(chalk.cyan(`Found ${matchingProcesses.length} process(es) matching "${pattern}":\n`));

    // Display and kill each process
    for (const proc of matchingProcesses) {
      // Check if this is a protected PID
      if (protectedPids.includes(proc.pid)) {
        console.log(chalk.yellow(`PID ${proc.pid} (${proc.name})`));
        console.log(chalk.gray(`  Skipped: Currently running CLI or parent process\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: "Currently running CLI or parent process"
        });
        continue;
      }

      console.log(chalk.yellow(`PID ${proc.pid} (${proc.name})`));

      // Check if process still exists (may have been killed as child of previous process)
      const stillExists = await processExists(proc.pid);
      if (!stillExists) {
        console.log(chalk.gray(`  Already terminated (likely child of previous process)\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: "Already terminated"
        });
        continue;
      }

      // Check if it matches system process pattern
      if (matchesSystemPattern(proc.name)) {
        console.log(chalk.red(`  Skipped: Matches system process pattern\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: "Matches system process pattern"
        });
        continue;
      }

      // Check safety
      const safetyCheck = canKillProcess({
        name: proc.name,
        pid: proc.pid,
        path: proc.path,
        user: proc.user
      });

      if (!safetyCheck.safe) {
        console.log(chalk.gray(`  Skipped: ${safetyCheck.reason}\n`));
        results.skipped.push({
          pid: proc.pid,
          name: proc.name,
          reason: safetyCheck.reason
        });
        continue;
      }

      // Kill the process
      const killResult = await killProcessSafe(proc.pid, force);

      if (killResult.success) {
        console.log(chalk.green(`  Killed successfully\n`));
        results.killed.push({
          pid: proc.pid,
          name: proc.name
        });
      } else {
        console.log(chalk.red(`  Failed: ${killResult.reason}\n`));
        results.failed.push({
          pid: proc.pid,
          name: proc.name,
          reason: killResult.reason
        });
      }
    }

    return results;
  } catch (error) {
    console.error(chalk.red("Error killing processes by name:"), error.message);
    return results;
  }
}

/**
 * Log a kill action with resource usage
 * @param {string} pid - Process ID
 * @param {Object} processInfo - Process information
 */
function logKillAction(pid, processInfo) {
  try {
    // Create log entry with resource usage
    const logEntry = {
      timestamp: new Date().toISOString(),
      pid,
      name: processInfo.name,
      cpu: processInfo.cpu,
      memory: processInfo.memoryMB,
      command: processInfo.command
    };

    // Use existing logger if available, otherwise log to console
    if (typeof logAction === "function") {
      logAction(pid, {
        pid,
        command: `${processInfo.name} (CPU: ${processInfo.cpu}%, Mem: ${processInfo.memoryMB.toFixed(0)}MB)`
      });
    }
  } catch (error) {
    // Silently fail - logging shouldn't break the kill operation
    console.error("Error logging kill action:", error.message);
  }
}

/**
 * Get list of protected PIDs (current process and its parents)
 * @returns {Array<string>} Array of protected PIDs
 */
function getProtectedPids() {
  const protectedPids = [];
  
  // Add current process PID
  protectedPids.push(process.pid.toString());
  
  // Add parent PID if available
  if (process.ppid) {
    protectedPids.push(process.ppid.toString());
  }
  
  return protectedPids;
}

/**
 * Check if a process still exists
 * @param {string} pid - Process ID
 * @returns {Promise<boolean>} True if process exists
 */
async function processExists(pid) {
  try {
    const platform = getPlatform();
    
    if (platform === "win32") {
      // On Windows, use tasklist to check if process exists
      const { stdout } = await execa(`tasklist /FI "PID eq ${pid}" /NH`, { shell: true });
      return stdout.includes(pid);
    } else {
      // On Unix, use ps to check if process exists
      const { stdout } = await execa(`ps -p ${pid}`, { shell: true });
      return stdout.includes(pid);
    }
  } catch (error) {
    // If command fails, process doesn't exist
    return false;
  }
}

/**
 * Display summary of kill results
 * @param {Object} results - Results object with killed, failed, skipped arrays
 */
export function displayKillSummary(results) {
  console.log(chalk.bold("\nSummary:"));
  console.log(chalk.green(`  Killed: ${results.killed.length}`));
  console.log(chalk.gray(`  Skipped: ${results.skipped.length}`));
  console.log(chalk.red(`  Failed: ${results.failed.length}`));

  // Show details of failed kills
  if (results.failed.length > 0) {
    console.log(chalk.red("\nFailed processes:"));
    results.failed.forEach((proc) => {
      console.log(chalk.red(`  - PID ${proc.pid} (${proc.name}): ${proc.reason}`));
    });
  }

  // Show details of skipped processes
  if (results.skipped.length > 0 && results.skipped.length <= 5) {
    console.log(chalk.gray("\nSkipped processes:"));
    results.skipped.forEach((proc) => {
      console.log(chalk.gray(`  - PID ${proc.pid} (${proc.name}): ${proc.reason}`));
    });
  } else if (results.skipped.length > 5) {
    console.log(chalk.gray(`\nSkipped ${results.skipped.length} system/protected processes`));
  }
}
