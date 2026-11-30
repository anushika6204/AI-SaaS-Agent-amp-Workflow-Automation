import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import swaggerUi from "swagger-ui-express";
import openapi from "./openapi";
import { ApiError } from "./errors";
import { store, id } from "./store";
import { canAccess, encryptSecret, signToken, verifyToken } from "./security";
import { agentSchema, promptSchema, tenantSchema, toolSchema } from "./validation";
import type { Identity, Role } from "./types";

declare global {
  namespace Express {
    interface Request {
      identity?: Identity;
      requestId: string;
    }
  }
}

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:3000" }));
  app.use(express.json({ limit: "2mb" }));
  app.use((req, _res, next) => {
    req.requestId = req.header("x-request-id") || crypto.randomUUID();
    next();
  });

  app.get("/health", (_req, res) => res.json({ status: "ok", service: "core-api" }));
  app.get("/ready", (_req, res) => res.json({ status: store ? "ready" : "degraded" }));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
  app.get("/openapi.json", (_req, res) => res.json(openapi));

  app.post("/api/v1/auth/register", async (req, res, next) => {
    try {
      const body = z.object({
        tenantName: z.string().min(2).max(100),
        tenantSlug: z.string().regex(/^[a-z0-9-]+$/),
        email: z.string().email(),
        password: z.string().min(12).max(128),
        role: z.enum(["organization_owner", "ai_builder", "workflow_operator", "auditor"]).default("organization_owner"),
      }).parse(req.body);
      if ([...store.tenants.values()].some((tenant) => tenant.slug === body.tenantSlug)) {
        throw new ApiError(409, "TENANT_EXISTS", "Tenant slug already exists");
      }
      const tenantId = id("tenant");
      const userId = id("user");
      store.tenants.set(tenantId, { id: tenantId, name: body.tenantName, slug: body.tenantSlug, monthlyTokenLimit: 1_000_000 });
      store.users.set(userId, { id: userId, tenantId, email: body.email, passwordHash: await bcrypt.hash(body.password, 12), role: body.role });
      const token = signToken({ sub: userId, tenantId, role: body.role as Role });
      res.status(201).json({ data: { accessToken: token, tenantId, userId }, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/auth/login", async (req, res, next) => {
    try {
      const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
      const user = [...store.users.values()].find((item) => item.email === body.email);
      if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
        throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
      }
      const token = signToken({ sub: user.id, tenantId: user.tenantId, role: user.role });
      res.json({ data: { accessToken: token, tenantId: user.tenantId, userId: user.id }, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.use("/api/v1", (req, _res, next) => {
    if (req.path.startsWith("/auth/")) return next();
    const authorization = req.header("authorization");
    if (!authorization?.startsWith("Bearer ")) throw new ApiError(401, "UNAUTHENTICATED", "Bearer token required");
    try {
      req.identity = verifyToken(authorization.slice(7));
      next();
    } catch {
      next(new ApiError(401, "INVALID_TOKEN", "Access token is invalid or expired"));
    }
  });

  function tenantParam(req: Request) {
    const tenantId = Array.isArray(req.params.tenantId) ? req.params.tenantId[0] : req.params.tenantId;
    if (!req.identity || !canAccess(req.identity, tenantId)) throw new ApiError(403, "TENANT_FORBIDDEN", "Tenant access denied");
    return tenantId;
  }

  app.patch("/api/v1/tenants/:tenantId", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      if (!canAccess(req.identity!, tenantId, ["organization_owner", "platform_administrator"])) throw new ApiError(403, "FORBIDDEN", "Owner role required");
      const body = tenantSchema.partial().parse(req.body);
      const tenant = store.tenants.get(tenantId);
      if (!tenant) throw new ApiError(404, "NOT_FOUND", "Tenant not found");
      Object.assign(tenant, body);
      res.json({ data: tenant, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/tenants/:tenantId/agents", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      if (!canAccess(req.identity!, tenantId, ["organization_owner", "ai_builder", "platform_administrator"])) throw new ApiError(403, "FORBIDDEN", "Builder role required");
      const body = agentSchema.parse(req.body);
      const agent = { id: id("agent"), tenantId, ...body, createdAt: new Date().toISOString() };
      store.agents.set(agent.id, agent);
      store.audit.push({ id: id("audit"), tenantId, action: "agent.created", resourceId: agent.id, actorId: req.identity!.sub });
      res.status(201).json({ data: agent, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.get("/api/v1/tenants/:tenantId/agents", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
      const all = [...store.agents.values()].filter((item) => item.tenantId === tenantId);
      res.json({ data: all.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: all.length }, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/tenants/:tenantId/prompts", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      const body = promptSchema.parse(req.body);
      const agent = store.agents.get(body.agentId);
      if (!agent || agent.tenantId !== tenantId) throw new ApiError(404, "AGENT_NOT_FOUND", "Agent not found");
      const versions = [...store.prompts.values()].filter((item) => item.tenantId === tenantId && item.agentId === body.agentId);
      const prompt = { id: id("prompt"), tenantId, agentId: body.agentId, content: body.content, changeSummary: body.changeSummary, version: versions.length + 1, createdAt: new Date().toISOString() };
      store.prompts.set(prompt.id, prompt);
      res.status(201).json({ data: prompt, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/tenants/:tenantId/tools", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      if (!canAccess(req.identity!, tenantId, ["organization_owner", "ai_builder", "platform_administrator"])) throw new ApiError(403, "FORBIDDEN", "Builder role required");
      const body = toolSchema.parse(req.body);
      const tool = { id: id("tool"), tenantId, name: body.name, endpointUrl: body.endpointUrl, method: body.method, jsonSchema: body.jsonSchema, allowlisted: body.allowlisted, encryptedSecret: body.encryptedSecret ? encryptSecret(body.encryptedSecret) : null };
      store.tools.set(tool.id, tool);
      res.status(201).json({ data: { ...tool, encryptedSecret: tool.encryptedSecret ? "[stored encrypted]" : null }, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/tenants/:tenantId/executions", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      const body = z.object({ agentId: z.string(), input: z.string().min(1).max(50000), idempotencyKey: z.string().min(8).max(128).optional() }).parse(req.body);
      if (body.idempotencyKey) {
        const duplicate = [...store.executions.values()].find((item) => item.tenantId === tenantId && item.idempotencyKey === body.idempotencyKey);
        if (duplicate) return res.json({ data: duplicate, requestId: req.requestId });
      }
      const agent = store.agents.get(body.agentId);
      if (!agent || agent.tenantId !== tenantId) throw new ApiError(404, "AGENT_NOT_FOUND", "Agent not found");
      const prompt = [...store.prompts.values()].filter((item) => item.tenantId === tenantId && item.agentId === agent.id).sort((a, b) => b.version - a.version)[0];
      if (!prompt) throw new ApiError(409, "PROMPT_REQUIRED", "The agent needs an active prompt");
      const execution: any = { id: id("execution"), tenantId, agentId: agent.id, promptId: prompt.id, input: body.input, idempotencyKey: body.idempotencyKey, status: "running", steps: [], startedAt: new Date().toISOString() };
      store.executions.set(execution.id, execution);
      setTimeout(() => {
        execution.status = "completed";
        execution.output = "Synthetic completed response.";
        execution.completedAt = new Date().toISOString();
        execution.tokenUsage = 120;
        store.usage.push({ tenantId, executionId: execution.id, inputTokens: 80, outputTokens: 40, costCents: 1 });
      }, 50);
      res.status(202).json({ data: execution, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.post("/api/v1/tenants/:tenantId/approvals", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      const body = z.object({ executionId: z.string(), decision: z.enum(["approved", "rejected"]), reason: z.string().max(500).optional() }).parse(req.body);
      const execution = store.executions.get(body.executionId);
      if (!execution || execution.tenantId !== tenantId) throw new ApiError(404, "EXECUTION_NOT_FOUND", "Execution not found");
      if (!canAccess(req.identity!, tenantId, ["organization_owner", "workflow_operator", "platform_administrator"])) throw new ApiError(403, "APPROVER_REQUIRED", "Workflow approver role required");
      const approval = { id: id("approval"), tenantId, executionId: body.executionId, decision: body.decision, reason: body.reason, actorId: req.identity!.sub, createdAt: new Date().toISOString() };
      store.approvals.set(approval.id, approval);
      res.status(201).json({ data: approval, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.get("/api/v1/tenants/:tenantId/usage", (req, res, next) => {
    try {
      const tenantId = tenantParam(req);
      const usage = store.usage.filter((item) => item.tenantId === tenantId);
      res.json({ data: { executions: usage.length, inputTokens: usage.reduce((n, item) => n + item.inputTokens, 0), outputTokens: usage.reduce((n, item) => n + item.outputTokens, 0), costCents: usage.reduce((n, item) => n + item.costCents, 0) }, requestId: req.requestId });
    } catch (error) { next(error); }
  });

  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ApiError) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message, details: error.details }, requestId: req.requestId });
    }
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Request validation failed", details: error.flatten() }, requestId: req.requestId });
    }
    console.error(error);
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unexpected server error" }, requestId: req.requestId });
  });

  return app;
}
