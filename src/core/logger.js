import fs from "fs";
import os from "os";
import path from "path";
import chalk from "chalk";

const LOG_DIR = path.join(os.homedir(), ".portdoctor");
const LOG_FILE = path.join(LOG_DIR, "history.log");

/**
 * Log a port-clearing action to the history file
 * @param {string} port - Port number that was cleared
 * @param {{pid: string, command: string}} processInfo - Information about the killed process
 */
export function logAction(port, processInfo) {
  try {
    // Create log directory if it doesn't exist
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }

    // Format log entry with timestamp
    const timestamp = new Date().toLocaleString();
    const logEntry = `[${timestamp}] Killed PID ${processInfo.pid} on port ${port} (${processInfo.command})\n`;

    // Append to log file
    fs.appendFileSync(LOG_FILE, logEntry, "utf8");

    // Display log file path to user
    console.log(chalk.gray(`Logged to ${LOG_FILE}`));
  } catch (error) {
    // Silently fail if logging fails - don't block the main operation
    // Could optionally log to console in debug mode
  }
}
