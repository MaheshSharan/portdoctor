import { getPlatform } from "../utils/platform.js";

/**
 * Critical Windows system processes that must never be terminated
 * Terminating these can cause system crashes, blue screens, or data loss
 */
const WINDOWS_SYSTEM_PROCESSES = [
  // Core system processes
  "System",
  "Registry",
  "smss.exe",
  "csrss.exe",
  "wininit.exe",
  "services.exe",
  "lsass.exe",
  "lsm.exe",
  "svchost.exe",
  "winlogon.exe",
  
  // Desktop and UI
  "dwm.exe",
  "explorer.exe",
  "taskmgr.exe",
  "sihost.exe",
  "fontdrvhost.exe",
  
  // Security and authentication
  "SecurityHealthService.exe",
  "MsMpEng.exe",
  "NisSrv.exe",
  
  // System services
  "RuntimeBroker.exe",
  "SearchIndexer.exe",
  "spoolsv.exe",
  "conhost.exe",
  "dllhost.exe",
  "audiodg.exe",
  
  // Windows Update and maintenance
  "TrustedInstaller.exe",
  "TiWorker.exe",
  "wuauclt.exe",
  "MoUsoCoreWorker.exe",
  
  // Memory and resource management
  "MemCompression",
  "Memory Compression",
  
  // Critical drivers and services
  "csrss",
  "winlogon",
  "wininit"
];

/**
 * Critical Unix/Linux system processes
 */
const UNIX_SYSTEM_PROCESSES = [
  "init",
  "systemd",
  "kthreadd",
  "ksoftirqd",
  "migration",
  "watchdog",
  "cpuhp",
  "kdevtmpfs",
  "netns",
  "khungtaskd",
  "oom_reaper",
  "writeback",
  "kcompactd",
  "ksmd",
  "khugepaged",
  "kintegrityd",
  "kblockd",
  "kworker",
  "kswapd",
  "launchd"
];

/**
 * System directories that contain critical processes (Windows)
 */
const WINDOWS_SYSTEM_PATHS = [
  "C:\\Windows\\System32",
  "C:\\Windows\\SysWOW64",
  "C:\\Windows\\",
  "C:\\Program Files\\Windows Defender",
  "C:\\Program Files\\WindowsApps",
  "\\SystemRoot\\System32",
  "\\SystemRoot\\SysWOW64"
];

/**
 * System directories that contain critical processes (Unix)
 */
const UNIX_SYSTEM_PATHS = [
  "/sbin",
  "/usr/sbin",
  "/bin",
  "/usr/bin",
  "/System/Library",
  "/Library/Apple"
];

/**
 * System users that indicate critical processes (Windows)
 */
const WINDOWS_SYSTEM_USERS = [
  "NT AUTHORITY\\SYSTEM",
  "NT AUTHORITY\\LOCAL SERVICE",
  "NT AUTHORITY\\NETWORK SERVICE",
  "SYSTEM",
  "LOCAL SERVICE",
  "NETWORK SERVICE"
];

/**
 * System users that indicate critical processes (Unix)
 */
const UNIX_SYSTEM_USERS = [
  "root",
  "daemon",
  "sys",
  "sync",
  "bin",
  "systemd-network",
  "systemd-resolve",
  "_windowserver"
];

/**
 * Check if a process is a system process
 * @param {Object} processInfo - Process information
 * @param {string} processInfo.name - Process name
 * @param {string} processInfo.pid - Process ID
 * @param {string} [processInfo.path] - Executable path
 * @param {string} [processInfo.user] - Process owner/user
 * @returns {boolean} True if system process
 */
export function isSystemProcess(processInfo) {
  if (!processInfo || !processInfo.name) {
    return false;
  }

  const platform = getPlatform();
  const processName = processInfo.name.toLowerCase();
  const pid = parseInt(processInfo.pid);

  // Check PID range - very low PIDs are typically system processes
  if (pid < 100 && platform === "win32") {
    return true;
  }
  if (pid < 10 && platform !== "win32") {
    return true;
  }

  // Check against process name whitelist
  if (platform === "win32") {
    const isWhitelisted = WINDOWS_SYSTEM_PROCESSES.some(
      (sysProc) => processName === sysProc.toLowerCase() || processName.startsWith(sysProc.toLowerCase())
    );
    if (isWhitelisted) {
      return true;
    }
  } else {
    const isWhitelisted = UNIX_SYSTEM_PROCESSES.some(
      (sysProc) => processName === sysProc.toLowerCase() || processName.startsWith(sysProc.toLowerCase())
    );
    if (isWhitelisted) {
      return true;
    }
  }

  // Check executable path
  if (processInfo.path) {
    const pathLower = processInfo.path.toLowerCase();
    const systemPaths = platform === "win32" ? WINDOWS_SYSTEM_PATHS : UNIX_SYSTEM_PATHS;
    
    const isSystemPath = systemPaths.some((sysPath) => 
      pathLower.includes(sysPath.toLowerCase())
    );
    
    if (isSystemPath) {
      return true;
    }
  }

  // Check process user/owner
  if (processInfo.user) {
    const userUpper = processInfo.user.toUpperCase();
    const systemUsers = platform === "win32" ? WINDOWS_SYSTEM_USERS : UNIX_SYSTEM_USERS;
    
    const isSystemUser = systemUsers.some((sysUser) => 
      userUpper === sysUser.toUpperCase() || userUpper.includes(sysUser.toUpperCase())
    );
    
    if (isSystemUser) {
      return true;
    }
  }

  return false;
}

/**
 * Check if a process can be safely killed
 * @param {Object} processInfo - Process information
 * @param {string} processInfo.name - Process name
 * @param {string} processInfo.pid - Process ID
 * @param {string} [processInfo.path] - Executable path
 * @param {string} [processInfo.user] - Process owner/user
 * @returns {Object} Result with safe flag and reason
 */
export function canKillProcess(processInfo) {
  if (!processInfo || !processInfo.name || !processInfo.pid) {
    return {
      safe: false,
      reason: "Invalid process information"
    };
  }

  // Check if it's a system process
  if (isSystemProcess(processInfo)) {
    return {
      safe: false,
      reason: `${processInfo.name} is a critical system process. Terminating it may cause system instability or crash.`
    };
  }

  // Additional safety check for very low PIDs
  const pid = parseInt(processInfo.pid);
  if (isNaN(pid)) {
    return {
      safe: false,
      reason: "Invalid process ID"
    };
  }

  const platform = getPlatform();
  if (platform === "win32" && pid < 100) {
    return {
      safe: false,
      reason: "Process has a very low PID indicating it's a critical system process"
    };
  }

  if (platform !== "win32" && pid < 10) {
    return {
      safe: false,
      reason: "Process has a very low PID indicating it's a critical system process"
    };
  }

  // Process is safe to kill
  return {
    safe: true
  };
}

/**
 * Get a list of all system process names for the current platform
 * @returns {string[]} Array of system process names
 */
export function getSystemProcessList() {
  const platform = getPlatform();
  return platform === "win32" ? [...WINDOWS_SYSTEM_PROCESSES] : [...UNIX_SYSTEM_PROCESSES];
}

/**
 * Check if a process name matches a system process pattern
 * @param {string} processName - Process name to check
 * @returns {boolean} True if matches system process pattern
 */
export function matchesSystemPattern(processName) {
  if (!processName) {
    return false;
  }

  const nameLower = processName.toLowerCase();
  const platform = getPlatform();
  const systemProcesses = platform === "win32" ? WINDOWS_SYSTEM_PROCESSES : UNIX_SYSTEM_PROCESSES;

  return systemProcesses.some((sysProc) => {
    const sysLower = sysProc.toLowerCase();
    return nameLower === sysLower || 
           nameLower.startsWith(sysLower) || 
           nameLower.includes(sysLower);
  });
}
