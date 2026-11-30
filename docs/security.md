# Security baseline

- JWT access tokens are short-lived and resource authorization checks include tenant and role.
- Tool credentials are encrypted at rest with AES-256-GCM.
- Model output is treated as untrusted and injection attempts receive refusal responses.
- CORS is restricted and Helmet sets HTTP security headers.
- Secrets are read from environment variables only; `.env.example` contains placeholders.
- Production deployments must add refresh-token revocation, key rotation, private network boundaries, and an external secret manager.
