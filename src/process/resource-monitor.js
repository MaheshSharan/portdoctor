import si from "systeminformation";

// Cache for process resources to avoid excessive system calls
const resourceCache = new Map();
const CACHE_DURATION = 1000; // 1 second

// Request deduplication - prevent concurrent identical requests
const pendingRequests = new Map();

/**
 * Get resource usage for a specific process
 * @param {string} pid - Process ID
 * @returns {Promise<{cpu: number, memory: number, memoryMB: number, gpu: number|null, uptime: string}>}
 */
export async function getProcessResources(pid) {
  // Validate PID input
  if (!pid || !/^\d+$/.test(pid.toString())) {
    throw new Error("Invalid PID: must be a positive integer");
  }

  const cacheKey = `process_${pid}`;
  const cached = resourceCache.get(cacheKey);

  // Return cached data if still valid
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  // Request deduplication - if same request is pending, wait for it
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }

  // Create promise for this request
  const requestPromise = (async () => {
    try {
      // Get all processes with resource information
      const processes = await si.processes();
      const process = processes.list.find((p) => p.pid.toString() === pid.toString());

      if (!process) {
        return {
          cpu: 0,
          memory: 0,
          memoryMB: 0,
          gpu: null,
          uptime: "N/A"
        };
      }

      // Calculate resources
      const cpu = process.cpu || 0;
      const memory = process.mem || 0;
      const memoryMB = process.memRss ? process.memRss / 1024 : 0; // memRss is in KB, convert to MB
      const uptime = formatUptimeFromStartTime(process.started);

      // TODO: Implement per-process GPU usage when supported by systeminformation or custom GPU telemetry
      // Currently, GPU usage per process is not reliably available across platforms
      const gpu = null;

      const result = {
        cpu: parseFloat(cpu.toFixed(2)),
        memory: parseFloat(memory.toFixed(2)),
        memoryMB: parseFloat(memoryMB.toFixed(2)),
        gpu,
        uptime
      };

      // Cache the result
      resourceCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;
    } catch (error) {
      console.error(`Error fetching process resources for PID ${pid}:`, error.message);
      return {
        cpu: 0,
        memory: 0,
        memoryMB: 0,
        gpu: null,
        uptime: "N/A"
      };
    } finally {
      // Remove from pending requests
      pendingRequests.delete(cacheKey);
    }
  })();

  // Store pending request
  pendingRequests.set(cacheKey, requestPromise);

  return requestPromise;
}

/**
 * Get overall system resource usage
 * @returns {Promise<{totalCPU: number, totalMemory: number, usedMemory: number, availableMemory: number, memoryPercent: number, uptime: string, lastUpdated: number}>}
 */
export async function getSystemResources() {
  const cacheKey = "system_resources";
  const cached = resourceCache.get(cacheKey);

  // Return cached data if still valid
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return { ...cached.data, lastUpdated: cached.timestamp };
  }

  // Request deduplication
  if (pendingRequests.has(cacheKey)) {
    const result = await pendingRequests.get(cacheKey);
    return { ...result, lastUpdated: Date.now() };
  }

  // Create promise for this request
  const requestPromise = (async () => {
    try {
      // Fetch CPU, memory, and time in parallel for better performance
      const [cpuLoad, mem, time] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.time()
      ]);

      const totalCPU = cpuLoad.currentLoad || 0;

      // Get memory usage
      const totalMemory = mem.total / 1024 / 1024; // Convert to MB
      const usedMemory = mem.used / 1024 / 1024;
      const availableMemory = mem.available / 1024 / 1024;
      const memoryPercent = (usedMemory / totalMemory) * 100;

      // Get system uptime (time.uptime is in seconds)
      const uptimeMs = time.uptime * 1000;
      const uptime = formatDuration(uptimeMs);

      const result = {
        totalCPU: parseFloat(totalCPU.toFixed(2)),
        totalMemory: parseFloat(totalMemory.toFixed(2)),
        usedMemory: parseFloat(usedMemory.toFixed(2)),
        availableMemory: parseFloat(availableMemory.toFixed(2)),
        memoryPercent: parseFloat(memoryPercent.toFixed(2)),
        uptime
      };

      // Cache the result
      const timestamp = Date.now();
      resourceCache.set(cacheKey, {
        data: result,
        timestamp
      });

      return result;
    } catch (error) {
      console.error("Error fetching system resources:", error.message);
      return {
        totalCPU: 0,
        totalMemory: 0,
        usedMemory: 0,
        availableMemory: 0,
        memoryPercent: 0,
        uptime: "N/A"
      };
    } finally {
      pendingRequests.delete(cacheKey);
    }
  })();

  pendingRequests.set(cacheKey, requestPromise);
  const result = await requestPromise;
  return { ...result, lastUpdated: Date.now() };
}

/**
 * Get all processes with their resource usage
 * @returns {Promise<Array<{pid: string, name: string, cpu: number, memory: number, memoryMB: number, user: string, command: string, path: string, started: string|null}>>}
 */
export async function getAllProcessesWithResources() {
  const cacheKey = "all_processes";
  const cached = resourceCache.get(cacheKey);

  // Return cached data if still valid
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }

  // Request deduplication
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    try {
      const processes = await si.processes();
      
      const result = processes.list.map((proc) => ({
        pid: proc.pid.toString(),
        name: proc.name || "Unknown",
        cpu: parseFloat((proc.cpu || 0).toFixed(2)),
        memory: parseFloat((proc.mem || 0).toFixed(2)),
        memoryMB: parseFloat(((proc.memRss || 0) / 1024).toFixed(2)), // memRss is in KB, convert to MB
        user: proc.user || "Unknown",
        command: proc.command || "",
        path: proc.path || "",
        started: proc.started || null
      }));

      // Cache the result
      resourceCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;
    } catch (error) {
      console.error("Error fetching all processes:", error.message);
      return [];
    } finally {
      pendingRequests.delete(cacheKey);
    }
  })();

  pendingRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

/**
 * Format duration in milliseconds to human-readable format
 * @param {number} durationMs - Duration in milliseconds
 * @returns {string} Formatted duration (e.g., "2h 30m", "5d 3h")
 */
export function formatDuration(durationMs) {
  if (!durationMs || durationMs < 0) {
    return "N/A";
  }

  try {
    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      const remainingHours = hours % 24;
      return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
    }

    if (hours > 0) {
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }

    if (minutes > 0) {
      const remainingSeconds = seconds % 60;
      return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
    }

    return `${seconds}s`;
  } catch (error) {
    return "N/A";
  }
}

/**
 * Format uptime from start timestamp to human-readable format
 * @param {number|string} started - Start timestamp or date
 * @returns {string} Formatted uptime (e.g., "2h 30m", "5d 3h")
 */
export function formatUptimeFromStartTime(started) {
  if (!started) {
    return "N/A";
  }

  try {
    const startTime = typeof started === "string" ? new Date(started).getTime() : started;
    const now = Date.now();
    const uptimeMs = now - startTime;

    return formatDuration(uptimeMs);
  } catch (error) {
    return "N/A";
  }
}

/**
 * Format bytes to human-readable format
 * @param {number} bytes - Number of bytes
 * @returns {string} Formatted string (e.g., "1.5 GB", "256 MB")
 */
export function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/**
 * Format memory in MB to human-readable format
 * @param {number} mb - Memory in megabytes
 * @returns {string} Formatted string
 */
export function formatMemoryMB(mb) {
  if (mb < 1024) {
    return `${mb.toFixed(2)} MB`;
  }
  return `${(mb / 1024).toFixed(2)} GB`;
}

/**
 * Clear the resource cache
 */
export function clearCache() {
  resourceCache.clear();
}

/**
 * Get GPU information if available
 * @returns {Promise<Array<{model: string, vendor: string, vram: number}>>}
 */
export async function getGPUInfo() {
  try {
    const graphics = await si.graphics();
    return graphics.controllers.map((gpu) => ({
      model: gpu.model || "Unknown",
      vendor: gpu.vendor || "Unknown",
      vram: gpu.vram || 0
    }));
  } catch (error) {
    return [];
  }
}
