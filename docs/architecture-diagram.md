# Architecture diagram

```mermaid
flowchart LR
  Browser[Next.js UI] --> API[Express Core API]
  API --> PG[(PostgreSQL)]
  API --> Redis[(Redis)]
  API --> Gateway[FastAPI Gateway]
  Gateway --> Provider[Mock / OpenAI Adapter]
  Gateway --> Vector[(Qdrant)]
  Redis --> Worker[BullMQ Worker]
  Worker --> Gateway
```
