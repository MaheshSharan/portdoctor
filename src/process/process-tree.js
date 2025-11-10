import chalk from "chalk";
import si from "systeminformation";
import { isSystemProcess } from "./safety-checker.js";
import { formatCPU, formatMemory } from "../utils/table-formatter.js";

/**
 * Show process tree hierarchy
 * @param {Object} options - Tree options
 * @param {boolean} [options.user] - Show only user processes
 * @param {string} [options.pid] - Highlight specific PID
 * @returns {Promise<void>}
 */
export async function showProcessTree(options = {}) {
  try {
    console.log(chalk.cyan("Building process tree...\n"));

    // Get all processes
    const processData = await si.processes();
    let processes = processData.list;

    if (processes.length === 0) {
      console.log(chalk.yellow("No processes found."));
      return;
    }

    // Filter to user processes if requested
    if (options.user) {
      processes = processes.filter((proc) => {
        return !isSystemProcess({
          name: proc.name,
          pid: proc.pid.toString(),
          path: proc.path,
          user: proc.user
        });
      });

      if (processes.length === 0) {
        console.log(chalk.yellow("No user processes found."));
        return;
      }
    }

    // Build parent-child relationship map
    const processMap = buildProcessMap(processes);

    // Find root processes (no parent or parent not in list)
    const rootProcesses = findRootProcesses(processes, processMap);

    // Display tree
    console.log(chalk.bold("Process Tree:\n"));

    rootProcesses.forEach((rootProc, index) => {
      const isLast = index === rootProcesses.length - 1;
      displayProcessNode(rootProc, processMap, "", isLast, options.pid);
    });

    console.log();
  } catch (error) {
    console.error(chalk.red("Error building process tree:"), error.message);
    process.exit(1);
  }
}

/**
 * Build a map of parent-child relationships
 * @param {Array} processes - Array of process objects
 * @returns {Map} Map of PID to array of child processes
 */
function buildProcessMap(processes) {
  const processMap = new Map();

  // Initialize map with all PIDs
  processes.forEach((proc) => {
    processMap.set(proc.pid.toString(), []);
  });

  // Build parent-child relationships
  processes.forEach((proc) => {
    if (proc.parentPid) {
      const parentPid = proc.parentPid.toString();
      if (processMap.has(parentPid)) {
        processMap.get(parentPid).push(proc);
      }
    }
  });

  // Sort children by PID for consistent display
  processMap.forEach((children) => {
    children.sort((a, b) => a.pid - b.pid);
  });

  return processMap;
}

/**
 * Find root processes (those without parents in the list)
 * @param {Array} processes - Array of process objects
 * @param {Map} processMap - Process relationship map
 * @returns {Array} Array of root processes
 */
function findRootProcesses(processes, processMap) {
  const allPids = new Set(processes.map((p) => p.pid.toString()));

  const roots = processes.filter((proc) => {
    // No parent PID means it's a root
    if (!proc.parentPid) {
      return true;
    }

    // Parent not in our process list means it's a root for our purposes
    return !allPids.has(proc.parentPid.toString());
  });

  // Sort roots by PID
  return roots.sort((a, b) => a.pid - b.pid);
}

/**
 * Display a process node and its children recursively
 * @param {Object} process - Process object
 * @param {Map} processMap - Process relationship map
 * @param {string} prefix - Current line prefix for indentation
 * @param {boolean} isLast - Whether this is the last child
 * @param {string} highlightPid - PID to highlight
 */
function displayProcessNode(process, processMap, prefix, isLast, highlightPid) {
  // Determine tree characters
  const connector = isLast ? "└── " : "├── ";
  const extension = isLast ? "    " : "│   ";

  // Format process information
  const pid = process.pid.toString();
  const name = process.name || "Unknown";
  const cpu = process.cpu || 0;
  const memoryMB = process.memRss ? process.memRss / 1024 / 1024 : 0;
  const memory = process.mem || 0;

  // Build display line
  let line = `${prefix}${connector}`;

  // Highlight if this is the target PID
  if (highlightPid && pid === highlightPid.toString()) {
    line += chalk.bold.cyan(`[${pid}] ${name}`);
  } else {
    line += `${chalk.cyan(pid)} ${name}`;
  }

  // Add resource usage
  line += ` ${chalk.gray("(")}${formatCPU(cpu)}${chalk.gray(", ")}${formatMemory(memoryMB, memory)}${chalk.gray(")")}`;

  console.log(line);

  // Display children
  const children = processMap.get(pid) || [];
  children.forEach((child, index) => {
    const childIsLast = index === children.length - 1;
    displayProcessNode(child, processMap, prefix + extension, childIsLast, highlightPid);
  });
}

/**
 * Show process tree for a specific process and its descendants
 * @param {string} pid - Root process ID
 * @returns {Promise<void>}
 */
export async function showProcessSubtree(pid) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    console.error(chalk.red("Error: Invalid PID"));
    process.exit(1);
  }

  try {
    console.log(chalk.cyan(`Building process tree for PID ${pid}...\n`));

    // Get all processes
    const processData = await si.processes();
    const processes = processData.list;

    // Find the target process
    const targetProcess = processes.find((p) => p.pid.toString() === pid.toString());

    if (!targetProcess) {
      console.log(chalk.yellow(`Process with PID ${pid} not found.`));
      return;
    }

    // Build process map
    const processMap = buildProcessMap(processes);

    // Display the subtree
    console.log(chalk.bold("Process Subtree:\n"));
    displayProcessNode(targetProcess, processMap, "", true, pid);

    console.log();
  } catch (error) {
    console.error(chalk.red("Error building process subtree:"), error.message);
    process.exit(1);
  }
}

/**
 * Get process hierarchy information
 * @param {string} pid - Process ID
 * @returns {Promise<{ancestors: Array, descendants: Array}>}
 */
export async function getProcessHierarchy(pid) {
  // Validate PID
  if (!pid || !/^\d+$/.test(pid.toString())) {
    throw new Error("Invalid PID: must be a positive integer");
  }

  try {
    const processData = await si.processes();
    const processes = processData.list;

    // Find target process
    const targetProcess = processes.find((p) => p.pid.toString() === pid.toString());

    if (!targetProcess) {
      return { ancestors: [], descendants: [] };
    }

    // Build process map
    const processMap = buildProcessMap(processes);

    // Get ancestors (parent chain)
    const ancestors = [];
    let currentPid = targetProcess.parentPid;

    while (currentPid) {
      const parent = processes.find((p) => p.pid.toString() === currentPid.toString());
      if (!parent) break;

      ancestors.push({
        pid: parent.pid.toString(),
        name: parent.name,
        cpu: parent.cpu || 0,
        memory: parent.mem || 0
      });

      currentPid = parent.parentPid;
    }

    // Get descendants (all children recursively)
    const descendants = [];
    const collectDescendants = (procPid) => {
      const children = processMap.get(procPid.toString()) || [];
      children.forEach((child) => {
        descendants.push({
          pid: child.pid.toString(),
          name: child.name,
          cpu: child.cpu || 0,
          memory: child.mem || 0
        });
        collectDescendants(child.pid);
      });
    };

    collectDescendants(pid);

    return { ancestors, descendants };
  } catch (error) {
    console.error("Error getting process hierarchy:", error.message);
    return { ancestors: [], descendants: [] };
  }
}
