import pino from "pino";
import { createApp } from "./app";

const logger = pino({ level: process.env.LOG_LEVEL || "info" });
const port = Number(process.env.PORT || 4000);
const server = createApp().listen(port, "0.0.0.0", () => logger.info({ port }, "AgentSphere API listening"));

async function shutdown(signal: string) {
  logger.info({ signal }, "shutting down");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
