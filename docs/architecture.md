# Architecture

## Ownership

- Express core API owns tenants, users, agents, prompts, tools, executions, approvals, usage, and audit records.
- FastAPI gateway owns document transformation and model-provider adapter logic. It does not become an authority for tenant business state.
- PostgreSQL is the system of record. Redis is used only for caching and BullMQ asynchronous work.
- Qdrant is an interchangeable vector index; PostgreSQL metadata and document ownership remain authoritative.

## Request path

Browser -> Next.js -> Express REST API -> PostgreSQL

Browser or Express -> FastAPI gateway -> provider adapter/mock

Express/worker -> Redis job queue -> BullMQ worker

## Concurrency and integrity

Execution idempotency keys are unique within a tenant. Approval state changes should use one transaction in a PostgreSQL implementation. Tenants are never selected without a tenant predicate. Execution steps are bounded and approvals create explicit audit events.

## Failure policy

Provider calls use bounded timeout and retry budgets. Tool calls require allowlists. Queue jobs use idempotency keys and a failed-job recovery path. The local implementation uses a mock provider unless `OPENAI_API_KEY` is configured.
