import Table from "cli-table3";
import chalk from "chalk";

/**
 * Format data as a beautiful table
 * @param {Array<Object>} data - Array of data objects
 * @param {Array<{key: string, header: string, width?: number, align?: 'left'|'right'|'center', format?: Function}>} columns - Column configuration
 * @param {Object} options - Table options
 * @returns {string} Formatted table string
 */
export function formatTable(data, columns, options = {}) {
  // Validate inputs
  if (!Array.isArray(data)) {
    throw new Error("Data must be an array");
  }

  if (!Array.isArray(columns) || columns.length === 0) {
    throw new Error("Columns must be a non-empty array");
  }

  // Handle empty data
  if (data.length === 0) {
    return chalk.gray("No data to display");
  }

  try {
    // Calculate column widths if not specified
    const processedColumns = columns.map((col) => {
      if (!col.key || !col.header) {
        throw new Error("Each column must have 'key' and 'header' properties");
      }

      let width = col.width;

      // Auto-calculate width if not provided
      if (!width) {
        const headerLength = col.header.length;
        const maxDataLength = Math.max(
          ...data.map((row) => {
            const value = row[col.key];
            const formatted = col.format ? col.format(value) : String(value || "");
            // Strip ANSI codes for length calculation
            return stripAnsi(formatted).length;
          })
        );
        width = Math.max(headerLength, maxDataLength, 5); // Minimum width of 5
      }

      return {
        ...col,
        width,
        align: col.align || "left"
      };
    });

    // Create table with configuration
    const table = new Table({
      head: processedColumns.map((col) => chalk.bold(col.header)),
      colWidths: processedColumns.map((col) => col.width + 2), // Add padding
      colAligns: processedColumns.map((col) => col.align),
      style: {
        head: [],
        border: ["gray"]
      },
      wordWrap: true,
      ...options
    });

    // Add rows
    data.forEach((row) => {
      const tableRow = processedColumns.map((col) => {
        const value = row[col.key];
        
        // Apply custom formatter if provided
        if (col.format) {
          return col.format(value, row);
        }

        // Default formatting
        return value !== null && value !== undefined ? String(value) : "";
      });

      table.push(tableRow);
    });

    return table.toString();
  } catch (error) {
    console.error("Error formatting table:", error.message);
    return chalk.red("Error formatting table data");
  }
}

/**
 * Create a resource usage bar (visual percentage indicator)
 * @param {number} percentage - Percentage value (0-100)
 * @param {number} width - Width of the bar in characters
 * @param {Object} options - Bar options
 * @returns {string} Formatted bar string
 */
export function formatResourceBar(percentage, width = 20, options = {}) {
  // Validate inputs
  if (typeof percentage !== "number" || isNaN(percentage)) {
    return chalk.gray("N/A");
  }

  // Clamp percentage between 0 and 100
  const clampedPercent = Math.max(0, Math.min(100, percentage));

  // Calculate filled portion
  const filledWidth = Math.round((clampedPercent / 100) * width);
  const emptyWidth = width - filledWidth;

  // Determine color based on thresholds
  let color = chalk.green;
  if (clampedPercent > 80) {
    color = chalk.red;
  } else if (clampedPercent > 50) {
    color = chalk.yellow;
  }

  // Custom thresholds if provided
  if (options.thresholds) {
    const { high = 80, medium = 50 } = options.thresholds;
    if (clampedPercent > high) {
      color = chalk.red;
    } else if (clampedPercent > medium) {
      color = chalk.yellow;
    } else {
      color = chalk.green;
    }
  }

  // Build bar
  const filledChar = options.filledChar || "█";
  const emptyChar = options.emptyChar || "░";

  const filled = color(filledChar.repeat(filledWidth));
  const empty = chalk.gray(emptyChar.repeat(emptyWidth));

  const percentText = `${clampedPercent.toFixed(1)}%`;

  return options.showPercentage !== false
    ? `${filled}${empty} ${color(percentText)}`
    : `${filled}${empty}`;
}

/**
 * Format a value with color based on thresholds
 * @param {number} value - Numeric value
 * @param {Object} thresholds - Threshold configuration
 * @returns {string} Colored value string
 */
export function colorizeValue(value, thresholds = { high: 80, medium: 50 }) {
  if (typeof value !== "number" || isNaN(value)) {
    return chalk.gray("N/A");
  }

  const { high = 80, medium = 50 } = thresholds;

  if (value > high) {
    return chalk.red(value.toFixed(2));
  } else if (value > medium) {
    return chalk.yellow(value.toFixed(2));
  } else {
    return chalk.green(value.toFixed(2));
  }
}

/**
 * Format CPU percentage with color
 * @param {number} cpu - CPU percentage
 * @returns {string} Formatted CPU string
 */
export function formatCPU(cpu) {
  if (typeof cpu !== "number" || isNaN(cpu)) {
    return chalk.gray("N/A");
  }

  const cpuStr = `${cpu.toFixed(1)}%`;

  if (cpu > 80) {
    return chalk.red(cpuStr);
  } else if (cpu > 50) {
    return chalk.yellow(cpuStr);
  } else {
    return chalk.green(cpuStr);
  }
}

/**
 * Format memory with color and units
 * @param {number} memoryMB - Memory in megabytes
 * @param {number} memoryPercent - Memory percentage (optional)
 * @returns {string} Formatted memory string
 */
export function formatMemory(memoryMB, memoryPercent = null) {
  if (typeof memoryMB !== "number" || isNaN(memoryMB)) {
    return chalk.gray("N/A");
  }

  let memStr;
  if (memoryMB < 1024) {
    memStr = `${memoryMB.toFixed(0)} MB`;
  } else {
    memStr = `${(memoryMB / 1024).toFixed(2)} GB`;
  }

  // Color based on percentage if provided
  if (memoryPercent !== null && typeof memoryPercent === "number") {
    if (memoryPercent > 80) {
      return chalk.red(memStr);
    } else if (memoryPercent > 50) {
      return chalk.yellow(memStr);
    } else {
      return chalk.green(memStr);
    }
  }

  return memStr;
}

/**
 * Format process name with truncation
 * @param {string} name - Process name
 * @param {number} maxLength - Maximum length
 * @returns {string} Formatted process name
 */
export function formatProcessName(name, maxLength = 30) {
  if (!name || typeof name !== "string") {
    return chalk.gray("Unknown");
  }

  if (name.length <= maxLength) {
    return name;
  }

  return name.substring(0, maxLength - 3) + "...";
}

/**
 * Create a simple horizontal separator
 * @param {number} width - Width of separator
 * @param {string} char - Character to use
 * @returns {string} Separator string
 */
export function createSeparator(width = 50, char = "─") {
  return chalk.gray(char.repeat(width));
}

/**
 * Strip ANSI color codes from string for length calculation
 * @param {string} str - String with ANSI codes
 * @returns {string} String without ANSI codes
 */
function stripAnsi(str) {
  if (typeof str !== "string") {
    return "";
  }
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, "");
}

/**
 * Format a summary box with title and content
 * @param {string} title - Box title
 * @param {Array<{label: string, value: string}>} items - Items to display
 * @returns {string} Formatted box
 */
export function formatSummaryBox(title, items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "";
  }

  const maxLabelLength = Math.max(...items.map((item) => item.label.length));
  const lines = [];

  lines.push(chalk.bold.cyan(`\n${title}`));
  lines.push(createSeparator(50));

  items.forEach((item) => {
    const paddedLabel = item.label.padEnd(maxLabelLength);
    lines.push(`${chalk.bold(paddedLabel)}: ${item.value}`);
  });

  lines.push(createSeparator(50));

  return lines.join("\n");
}

/**
 * Format a list with bullets
 * @param {Array<string>} items - List items
 * @param {string} bullet - Bullet character
 * @returns {string} Formatted list
 */
export function formatList(items, bullet = "•") {
  if (!Array.isArray(items) || items.length === 0) {
    return "";
  }

  return items.map((item) => `  ${chalk.cyan(bullet)} ${item}`).join("\n");
}

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export function truncate(text, maxLength) {
  if (!text || typeof text !== "string") {
    return "";
  }

  if (text.length <= maxLength) {
    return text;
  }

  return text.substring(0, maxLength - 3) + "...";
}
