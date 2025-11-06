import { execa } from "execa";
import { getKillCommand } from "../utils/platform.js";

/**
 * Kill a process by its PID
 * @param {string} pid - Process ID to terminate
 * @returns {Promise<boolean>} True if successful, false otherwise
 */
export async function killProcess(pid) {
  try {
    const command = getKillCommand(pid);
    
    await execa(command, { shell: true });
    
    return true;
  } catch (error) {
    // Process kill failed - could be permission error or process doesn't exist
    return false;
  }
}
