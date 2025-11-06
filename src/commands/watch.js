import chalk from "chalk";
import { findProcessByPort } from "../core/finder.js";
import { killProcess } from "../core/killer.js";

/**
 * Watch a port and auto-kill any process that uses it
 * @param {string} port - Port number to watch
 */
export async function watchPort(port) {
  console.log(chalk.cyan(`Watching port ${port}...`));
  console.log(chalk.gray("Press Ctrl+C to stop\n"));

  let killCount = 0;

  const checkAndKill = async () => {
    const processInfo = await findProcessByPort(port);

    if (processInfo) {
      console.log(chalk.yellow(`[${new Date().toLocaleTimeString()}] Process detected: PID ${processInfo.pid} (${processInfo.command})`));
      
      const killed = await killProcess(processInfo.pid);

      if (killed) {
        killCount++;
        console.log(chalk.green(`[${new Date().toLocaleTimeString()}] Successfully killed process ${processInfo.pid}`));
        console.log(chalk.gray(`Total kills: ${killCount}\n`));
      } else {
        console.log(chalk.red(`[${new Date().toLocaleTimeString()}] Failed to kill process ${processInfo.pid}\n`));
      }
    }
  };

  // Initial check
  await checkAndKill();

  // Set up interval to check every 2 seconds
  const interval = setInterval(checkAndKill, 2000);

  // Handle Ctrl+C gracefully
  process.on("SIGINT", () => {
    clearInterval(interval);
    console.log(chalk.cyan(`\n\nWatch stopped. Total processes killed: ${killCount}`));
    process.exit(0);
  });
}
