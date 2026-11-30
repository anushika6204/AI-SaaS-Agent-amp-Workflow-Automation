export type Role = "organization_owner" | "ai_builder" | "workflow_operator" | "auditor" | "platform_administrator";

export interface Identity {
  sub: string;
  tenantId: string;
  role: Role;
}
