import chalk from "chalk";
import si from "systeminformation";
import { getProcessResources, formatUptimeFromStartTime } from "./resource-monitor.js";
import { isSystemProcess, canKillProcess } from "./safety-checker.js";
import { formatSummaryBox, formatCPU, formatMemory, createSeparator } from "../utils/table-formatter.js";
import { getAllPortsInUse } from "../core/scanner.js";

/**
 * Show detailed information about a specific process
 * @param {string} pid - Process ID
 * @returns {Promise<void>}
 */
export async function showProcessInfo(pid) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    console.error(chalk.red("Error: Invalid PID. Must be a positive integer."));
    process.exit(1);
  }

  try {
    console.log(chalk.cyan(`Fetching information for process ${pid}...\n`));

    // Get process details from systeminformation
    const processes = await si.processes();
    const process = processes.list.find((p) => p.pid.toString() === pid.toString());

    if (!process) {
      console.log(chalk.yellow(`Process with PID ${pid} not found.`));
      console.log(chalk.gray("The process may have terminated or the PID is invalid."));
      return;
    }

    // Get resource usage
    const resources = await getProcessResources(pid);

    // Get ports used by this process
    const ports = await getProcessPorts(pid);

    // Check if system process
    const isSysProcess = isSystemProcess({
      name: process.name,
      pid: process.pid.toString(),
      path: process.path,
      user: process.user
    });

    // Check if safe to kill
    const safetyCheck = canKillProcess({
      name: process.name,
      pid: process.pid.toString(),
      path: process.path,
      user: process.user
    });

    // Display process information
    displayProcessInfo(process, resources, ports, isSysProcess, safetyCheck);

  } catch (error) {
    console.error(chalk.red("Error fetching process information:"), error.message);
    process.exit(1);
  }
}

/**
 * Get ports used by a specific process
 * @param {string} pid - Process ID
 * @returns {Promise<Array<string>>} Array of port numbers
 */
async function getProcessPorts(pid) {
  try {
    const allPorts = await getAllPortsInUse();
    return allPorts
      .filter((portInfo) => portInfo.pid === pid.toString())
      .map((portInfo) => portInfo.port);
  } catch (error) {
    return [];
  }
}

/**
 * Display formatted process information
 * @param {Object} process - Process object from systeminformation
 * @param {Object} resources - Resource usage data
 * @param {Array<string>} ports - Ports used by process
 * @param {boolean} isSysProcess - Whether it's a system process
 * @param {Object} safetyCheck - Safety check result
 */
function displayProcessInfo(process, resources, ports, isSysProcess, safetyCheck) {
  // Basic Information
  const basicInfo = [
    { label: "Process Name", value: chalk.bold(process.name || "Unknown") },
    { label: "PID", value: chalk.cyan(process.pid) },
    { label: "Parent PID", value: process.parentPid ? chalk.cyan(process.parentPid) : chalk.gray("N/A") },
    { label: "User", value: process.user || chalk.gray("Unknown") },
    { label: "Priority", value: process.priority !== undefined ? process.priority : chalk.gray("N/A") }
  ];

  console.log(formatSummaryBox("Basic Information", basicInfo));

  // Resource Usage
  const resourceInfo = [
    { label: "CPU Usage", value: formatCPU(resources.cpu) },
    { label: "Memory Usage", value: formatMemory(resources.memoryMB, resources.memory) },
    { label: "Memory %", value: `${resources.memory.toFixed(2)}%` },
    { label: "GPU Usage", value: resources.gpu !== null ? `${resources.gpu.toFixed(2)}%` : chalk.gray("N/A") },
    { label: "Uptime", value: resources.uptime }
  ];

  console.log(formatSummaryBox("Resource Usage", resourceInfo));

  // Process Details
  const detailsInfo = [];

  if (process.command) {
    detailsInfo.push({ 
      label: "Command", 
      value: truncateCommand(process.command, 60) 
    });
  }

  if (process.path) {
    detailsInfo.push({ 
      label: "Executable Path", 
      value: process.path 
    });
  }

  if (process.params) {
    detailsInfo.push({ 
      label: "Parameters", 
      value: process.params || chalk.gray("None") 
    });
  }

  if (detailsInfo.length > 0) {
    console.log(formatSummaryBox("Process Details", detailsInfo));
  }

  // Network Information
  if (ports.length > 0) {
    const networkInfo = [
      { label: "Open Ports", value: chalk.cyan(ports.join(", ")) },
      { label: "Port Count", value: ports.length }
    ];
    console.log(formatSummaryBox("Network Information", networkInfo));
  }

  // System Process Status
  const statusInfo = [
    { 
      label: "System Process", 
      value: isSysProcess ? chalk.red("Yes") : chalk.green("No") 
    },
    { 
      label: "Safe to Kill", 
      value: safetyCheck.safe ? chalk.green("Yes") : chalk.red("No") 
    }
  ];

  if (!safetyCheck.safe && safetyCheck.reason) {
    statusInfo.push({ 
      label: "Reason", 
      value: chalk.yellow(safetyCheck.reason) 
    });
  }

  console.log(formatSummaryBox("Safety Status", statusInfo));

  // Additional system information
  if (process.started) {
    const startTime = new Date(process.started);
    console.log(chalk.gray(`\nStarted: ${startTime.toLocaleString()}`));
  }

  // Warning for system processes
  if (isSysProcess) {
    console.log(chalk.red.bold("\n⚠️  WARNING: This is a critical system process!"));
    console.log(chalk.red("Terminating this process may cause system instability or crash."));
  }

  console.log(); // Empty line at end
}

/**
 * Truncate command string for display
 * @param {string} command - Command string
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated command
 */
function truncateCommand(command, maxLength) {
  if (!command || typeof command !== "string") {
    return chalk.gray("N/A");
  }

  if (command.length <= maxLength) {
    return command;
  }

  return command.substring(0, maxLength - 3) + "...";
}

/**
 * Get detailed process information (exported for use by other modules)
 * @param {string} pid - Process ID
 * @returns {Promise<Object|null>} Process information object or null
 */
export async function getProcessInfo(pid) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    throw new Error("Invalid PID: must be a positive integer");
  }

  try {
    const processes = await si.processes();
    const process = processes.list.find((p) => p.pid.toString() === pid.toString());

    if (!process) {
      return null;
    }

    const resources = await getProcessResources(pid);
    const ports = await getProcessPorts(pid);

    const isSysProcess = isSystemProcess({
      name: process.name,
      pid: process.pid.toString(),
      path: process.path,
      user: process.user
    });

    const safetyCheck = canKillProcess({
      name: process.name,
      pid: process.pid.toString(),
      path: process.path,
      user: process.user
    });

    return {
      pid: process.pid.toString(),
      name: process.name,
      parentPid: process.parentPid,
      user: process.user,
      command: process.command,
      path: process.path,
      params: process.params,
      priority: process.priority,
      started: process.started,
      cpu: resources.cpu,
      memory: resources.memory,
      memoryMB: resources.memoryMB,
      gpu: resources.gpu,
      uptime: resources.uptime,
      ports,
      isSystemProcess: isSysProcess,
      canKill: safetyCheck.safe,
      killReason: safetyCheck.reason
    };
  } catch (error) {
    console.error("Error getting process info:", error.message);
    return null;
  }
}
