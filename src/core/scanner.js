import { execa } from "execa";
import { getPlatform } from "../utils/platform.js";

/**
 * Get all ports currently in use on the system
 * @returns {Promise<Array<{port: string, pid: string, command: string}>>}
 */
export async function getAllPortsInUse() {
  try {
    const platform = getPlatform();
    let ports = [];

    if (platform === "win32") {
      ports = await getWindowsPorts();
    } else {
      ports = await getUnixPorts();
    }

    // Sort by port number
    return ports.sort((a, b) => parseInt(a.port) - parseInt(b.port));
  } catch (error) {
    return [];
  }
}

/**
 * Get all ports in use on Windows
 * @returns {Promise<Array<{port: string, pid: string, command: string}>>}
 */
async function getWindowsPorts() {
  const { stdout } = await execa("netstat -ano", { shell: true });
  const lines = stdout.split("\n");
  const portMap = new Map();

  for (const line of lines) {
    if (line.includes("LISTENING")) {
      const parts = line.trim().split(/\s+/);
      const address = parts[1];
      const pid = parts[parts.length - 1];

      if (address && address.includes(":")) {
        const port = address.split(":").pop();
        
        if (port && !isNaN(port) && !portMap.has(port)) {
          // Get process name
          let command = "unknown";
          try {
            const { stdout: tasklistOutput } = await execa(
              `tasklist /FI "PID eq ${pid}" /FO CSV /NH`,
              { shell: true }
            );
            const match = tasklistOutput.match(/"([^"]+)"/);
            if (match && match[1]) {
              command = match[1];
            }
          } catch (error) {
            // Ignore errors getting process name
          }

          portMap.set(port, { port, pid, command });
        }
      }
    }
  }

  return Array.from(portMap.values());
}

/**
 * Get all ports in use on Unix systems
 * @returns {Promise<Array<{port: string, pid: string, command: string}>>}
 */
async function getUnixPorts() {
  try {
    const { stdout } = await execa("lsof -i -P -n | grep LISTEN", { shell: true });
    const lines = stdout.split("\n");
    const portMap = new Map();

    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 9) {
        const command = parts[0];
        const pid = parts[1];
        const address = parts[8];

        if (address && address.includes(":")) {
          const port = address.split(":").pop();
          
          if (port && !isNaN(port) && !portMap.has(port)) {
            portMap.set(port, { port, pid, command });
          }
        }
      }
    }

    return Array.from(portMap.values());
  } catch (error) {
    return [];
  }
}
