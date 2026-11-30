# Database ER diagram

```mermaid
erDiagram
  TENANTS ||--o{ USERS : has
  TENANTS ||--o{ AGENTS : owns
  AGENTS ||--o{ PROMPT_VERSIONS : versions
  AGENTS ||--o{ EXECUTIONS : runs
  EXECUTIONS ||--o{ EXECUTION_STEPS : contains
  EXECUTIONS ||--o{ APPROVAL_EVENTS : has
  TENANTS ||--o{ DOCUMENTS : owns
  DOCUMENTS ||--o{ DOCUMENT_CHUNKS : contains
  TENANTS ||--o{ TOOLS : registers
  EXECUTIONS ||--o{ TOKEN_USAGE : measures
  TENANTS ||--o{ AUDIT_RECORDS : records
```
