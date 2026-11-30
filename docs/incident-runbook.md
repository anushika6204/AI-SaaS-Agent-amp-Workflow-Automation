# Incident runbook

## Cost spike
1. Disable affected provider or tenant in configuration.
2. Compare token usage and execution timelines.
3. Identify runaway step counts and missing idempotency.
4. Apply tenant spend limit and add a regression test.

## Cross-tenant retrieval
1. Freeze ingestion and retrieval.
2. Check tenant predicates on every chunk query.
3. Audit access logs and affected execution IDs.
4. Purge unsafe cache entries and add a denied-tenant test.

## Incorrect tool execution
1. Cancel the execution.
2. Verify tool allowlist and action replay status.
3. Require human approval for non-idempotent actions.
4. Record the root cause and prevention test.
