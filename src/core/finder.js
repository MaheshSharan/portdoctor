import { execa } from "execa";
import { getPlatform, getFindCommand } from "../utils/platform.js";

/**
 * Find the process using a specific port
 * @param {string} port - Port number to search for
 * @returns {Promise<{pid: string, command: string} | null>} Process info or null if not found
 */
export async function findProcessByPort(port) {
  try {
    const platform = getPlatform();
    const command = getFindCommand(port);
    
    const { stdout } = await execa(command, { shell: true });
    
    if (!stdout || stdout.trim() === "") {
      return null;
    }

    if (platform === "win32") {
      return parseWindowsOutput(stdout);
    } else {
      return parseUnixOutput(stdout);
    }
  } catch (error) {
    // Command failed or no process found
    return null;
  }
}

/**
 * Parse Windows netstat output to extract PID and process info
 * @param {string} output - Raw netstat output
 * @returns {{pid: string, command: string} | null}
 */
function parseWindowsOutput(output) {
  try {
    const lines = output.trim().split("\n");
    if (lines.length === 0) return null;
    
    // Get the first line (most relevant match)
    const firstLine = lines[0].trim();
    const parts = firstLine.split(/\s+/);
    
    // PID is the last column in netstat output
    const pid = parts[parts.length - 1];
    
    if (!pid || isNaN(pid)) {
      return null;
    }
    
    // Try to get process name using tasklist
    return getWindowsProcessName(pid);
  } catch (error) {
    return null;
  }
}

/**
 * Get Windows process name from PID using tasklist
 * @param {string} pid - Process ID
 * @returns {Promise<{pid: string, command: string}>}
 */
async function getWindowsProcessName(pid) {
  try {
    const { stdout } = await execa(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { shell: true });
    
    if (stdout && stdout.trim()) {
      // Parse CSV output: "processname.exe","PID","Session Name","Session#","Mem Usage"
      const match = stdout.match(/"([^"]+)"/);
      if (match && match[1]) {
        return { pid, command: match[1] };
      }
    }
  } catch (error) {
    // If tasklist fails, return with unknown command
  }
  
  return { pid, command: "unknown" };
}

/**
 * Parse Unix lsof output to extract PID and process name
 * @param {string} output - Raw lsof output
 * @returns {{pid: string, command: string} | null}
 */
function parseUnixOutput(output) {
  try {
    const lines = output.trim().split("\n");
    if (lines.length === 0) return null;
    
    // Get the first line (most relevant match)
    const firstLine = lines[0].trim();
    const parts = firstLine.split(/\s+/);
    
    // lsof output format: COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME
    if (parts.length < 2) return null;
    
    const command = parts[0];
    const pid = parts[1];
    
    if (!pid || isNaN(pid)) {
      return null;
    }
    
    return { pid, command };
  } catch (error) {
    return null;
  }
}
