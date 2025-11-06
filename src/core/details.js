import { execa } from "execa";
import { getPlatform } from "../utils/platform.js";

/**
 * Get detailed information about a process
 * @param {string} pid - Process ID
 * @returns {Promise<{commandLine?: string, memory?: string, startTime?: string} | null>}
 */
export async function getProcessDetails(pid) {
  try {
    const platform = getPlatform();

    if (platform === "win32") {
      return await getWindowsProcessDetails(pid);
    } else {
      return await getUnixProcessDetails(pid);
    }
  } catch (error) {
    return null;
  }
}

/**
 * Get Windows process details
 * @param {string} pid - Process ID
 * @returns {Promise<{commandLine?: string, memory?: string, startTime?: string}>}
 */
async function getWindowsProcessDetails(pid) {
  const details = {};

  try {
    // Get command line and memory using WMIC
    const { stdout } = await execa(
      `wmic process where ProcessId=${pid} get CommandLine,WorkingSetSize /format:list`,
      { shell: true }
    );

    const lines = stdout.split("\n");
    for (const line of lines) {
      if (line.startsWith("CommandLine=")) {
        details.commandLine = line.substring(12).trim();
      } else if (line.startsWith("WorkingSetSize=")) {
        const bytes = parseInt(line.substring(15).trim());
        if (!isNaN(bytes)) {
          details.memory = formatBytes(bytes);
        }
      }
    }
  } catch (error) {
    // Ignore errors
  }

  return details;
}

/**
 * Get Unix process details
 * @param {string} pid - Process ID
 * @returns {Promise<{commandLine?: string, memory?: string, startTime?: string}>}
 */
async function getUnixProcessDetails(pid) {
  const details = {};

  try {
    // Get command line
    const { stdout: cmdOutput } = await execa(`ps -p ${pid} -o command=`, { shell: true });
    details.commandLine = cmdOutput.trim();

    // Get memory and start time
    const { stdout: psOutput } = await execa(`ps -p ${pid} -o rss=,lstart=`, { shell: true });
    const parts = psOutput.trim().split(/\s+/);
    
    if (parts.length > 0) {
      const rssKb = parseInt(parts[0]);
      if (!isNaN(rssKb)) {
        details.memory = formatBytes(rssKb * 1024);
      }
      
      if (parts.length > 1) {
        details.startTime = parts.slice(1).join(" ");
      }
    }
  } catch (error) {
    // Ignore errors
  }

  return details;
}

/**
 * Format bytes to human-readable format
 * @param {number} bytes - Number of bytes
 * @returns {string} Formatted string
 */
function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}
