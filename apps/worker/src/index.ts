import { Worker } from "bullmq";
import pino from "pino";

const logger = pino({ level: process.env.LOG_LEVEL || "info" });
const connection = { url: process.env.REDIS_URL || "redis://localhost:6379" };

const worker = new Worker(
  "agentsphere",
  async (job) => {
    if (job.name === "document.ingest") {
      logger.info({ jobId: job.id, tenantId: job.data.tenantId }, "retry-safe document ingestion claimed");
      return { status: "queued_for_processing" };
    }
    throw new Error(`Unknown job type: ${job.name}`);
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 20, duration: 1000 },
  },
);

worker.on("failed", (job, error) => logger.error({ jobId: job?.id, error: error.message }, "job failed"));
worker.on("completed", (job) => logger.info({ jobId: job.id }, "job completed"));
