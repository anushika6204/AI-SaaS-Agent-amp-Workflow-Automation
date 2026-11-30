import crypto from "node:crypto";

export const store = {
  tenants: new Map<string, any>(),
  users: new Map<string, any>(),
  agents: new Map<string, any>(),
  prompts: new Map<string, any>(),
  tools: new Map<string, any>(),
  sources: new Map<string, any>(),
  executions: new Map<string, any>(),
  approvals: new Map<string, any>(),
  audit: [] as any[],
  usage: [] as any[],
};

export function id(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}
