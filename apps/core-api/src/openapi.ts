export default {
  openapi: "3.1.0",
  info: { title: "AgentSphere Core API", version: "1.0.0" },
  servers: [{ url: "http://localhost:4000" }],
  paths: {
    "/health": { get: { responses: { "200": { description: "Healthy" } } } },
    "/api/v1/auth/register": { post: { responses: { "201": { description: "Registered" } } } },
    "/api/v1/auth/login": { post: { responses: { "200": { description: "Authenticated" } } } },
    "/api/v1/tenants/{tenantId}/agents": {
      get: { parameters: [{ name: "tenantId", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Agent list" } } },
      post: { parameters: [{ name: "tenantId", in: "path", required: true, schema: { type: "string" } }], responses: { "201": { description: "Agent created" } } },
    },
  },
} as const;
