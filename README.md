# AgentSphere

AgentSphere is a multi-tenant AI agent, knowledge, tool, and workflow platform.

## Run locally

```bash
docker compose up --build
```

The services are:

- Web UI: http://localhost:3000
- Core API: http://localhost:4000
- Inference gateway: http://localhost:8000
- API docs: http://localhost:4000/docs
- Gateway docs: http://localhost:8000/docs

## Services

- `apps/web`: Next.js App Router UI
- `apps/core-api`: Express business API and PostgreSQL owner
- `apps/inference-gateway`: FastAPI document and model processing service
- `apps/worker`: BullMQ worker
- `infrastructure/postgres`: schema migrations

## Test

```bash
npm install
npm test
cd apps/inference-gateway
python -m pip install -r requirements.txt
pytest
docker compose config
```

Mocks are labeled in code and documentation. No real provider or payment credentials are required for local use.
