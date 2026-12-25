import { spawn } from "node:child_process";
import { loadEnvironment, readConfig } from "./config.js";

loadEnvironment();
const { port: apiPort } = readConfig();
const webPort = Number(process.env.DEV_WEB_PORT || 5173);
if (!Number.isInteger(webPort) || webPort < 1 || webPort > 65535 || webPort === apiPort) {
  throw new Error("DEV_WEB_PORT must be a valid port distinct from the API port.");
}
if (!process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL in your local .env file and run npm run db:migrate before starting Ordexra.");
}

const env = {
  ...process.env,
  FRONTEND_ORIGINS: process.env.FRONTEND_ORIGINS || `http://127.0.0.1:${webPort},http://localhost:${webPort}`,
  DEV_API_TARGET: process.env.DEV_API_TARGET || `http://127.0.0.1:${apiPort}`,
};
const commands = [
  ["Express API", ["server/index.js"]],
  ["Vite website", ["node_modules/vite/bin/vite.js", "--port", String(webPort), "--strictPort"]],
];
const children = commands.map(([label, args]) => ({ label, process: spawn(process.execPath, args, { env, stdio: "inherit" }) }));
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.process.exitCode == null && child.process.signalCode == null) child.process.kill();
  }
}

for (const child of children) {
  child.process.on("error", error => {
    console.error(`${child.label} could not start: ${error.message}`);
    stop(1);
  });
  child.process.on("exit", code => {
    if (!stopping) console.error(`${child.label} stopped.`);
    stop(code || 1);
  });
}
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));
