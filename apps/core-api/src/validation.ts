import { z } from "zod";

export const tenantSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(100),
  monthlyTokenLimit: z.number().int().min(0).default(1_000_000),
});

export const agentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).default(""),
  promptId: z.string().optional(),
  status: z.enum(["draft", "active", "disabled"]).default("draft"),
  maxSteps: z.number().int().min(1).max(20).default(8),
  monthlyCostLimitCents: z.number().int().min(0).default(1000),
});

export const promptSchema = z.object({
  agentId: z.string().min(1),
  content: z.string().trim().min(1).max(10000),
  changeSummary: z.string().trim().min(1).max(500),
});

export const toolSchema = z.object({
  name: z.string().trim().min(2).max(100),
  endpointUrl: z.string().url(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  jsonSchema: z.record(z.any()).default({}),
  encryptedSecret: z.string().optional(),
  allowlisted: z.boolean().default(false),
});
