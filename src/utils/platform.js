import os from "os";

/**
 * Get the current platform
 * @returns {'win32' | 'darwin' | 'linux'} Platform identifier
 */
export function getPlatform() {
  return os.platform();
}

/**
 * Get the platform-specific command to find a process using a port
 * @param {string} port - Port number to search for
 * @returns {string} Shell command to execute
 */
export function getFindCommand(port) {
  const platform = getPlatform();
  
  if (platform === "win32") {
    return `netstat -ano | findstr :${port}`;
  } else {
    // macOS and Linux
    return `lsof -i :${port} | grep LISTEN`;
  }
}

/**
 * Get the platform-specific command to kill a process by PID
 * @param {string} pid - Process ID to kill
 * @returns {string} Shell command to execute
 */
export function getKillCommand(pid) {
  const platform = getPlatform();
  
  if (platform === "win32") {
    return `taskkill /PID ${pid} /F`;
  } else {
    // macOS and Linux
    return `kill -9 ${pid}`;
  }
}
