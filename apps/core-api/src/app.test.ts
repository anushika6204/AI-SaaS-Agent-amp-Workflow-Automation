import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app";
import { store } from "./store";

describe("AgentSphere API", () => {
  it("returns health", async () => {
    const response = await request(createApp()).get("/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("registers and creates an agent", async () => {
    const app = createApp();
    const registered = await request(app).post("/api/v1/auth/register").send({
      tenantName: "Test Tenant",
      tenantSlug: `tenant-${Date.now()}`,
      email: `owner-${Date.now()}@example.com`,
      password: "a-secure-password",
      role: "organization_owner",
    });
    expect(registered.status).toBe(201);
    const { accessToken, tenantId } = registered.body.data;
    const created = await request(app)
      .post(`/api/v1/tenants/${tenantId}/agents`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ name: "Support Agent", description: "Synthetic test" });
    expect(created.status).toBe(201);
    expect(created.body.data.tenantId).toBe(tenantId);
  });

  it("rejects tenant cross-access", async () => {
    const app = createApp();
    const registered = await request(app).post("/api/v1/auth/register").send({
      tenantName: "Tenant A",
      tenantSlug: `tenant-a-${Date.now()}`,
      email: `a-${Date.now()}@example.com`,
      password: "a-secure-password",
    });
    const response = await request(app)
      .get("/api/v1/tenants/not-their-tenant/agents")
      .set("Authorization", `Bearer ${registered.body.data.accessToken}`);
    expect(response.status).toBe(403);
  });

  it("validates invalid agent input", async () => {
    const app = createApp();
    const registered = await request(app).post("/api/v1/auth/register").send({
      tenantName: "Tenant B",
      tenantSlug: `tenant-b-${Date.now()}`,
      email: `b-${Date.now()}@example.com`,
      password: "a-secure-password",
    });
    const response = await request(app)
      .post(`/api/v1/tenants/${registered.body.data.tenantId}/agents`)
      .set("Authorization", `Bearer ${registered.body.data.accessToken}`)
      .send({ name: "" });
    expect(response.status).toBe(400);
  });
});
