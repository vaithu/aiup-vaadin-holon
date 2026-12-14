# Migrating to the layered model (aiup-core 3.x)

Upstream (AI-Unified-Process/marketplace) deprecated combined stack plugins in favour of layer plugins driven by
`aiup-core` orchestrators. `aiup-holon / aiup-holon-vaadin` now ships **layer skills** for Holon + Vaadin and no longer carries
its own `/implement`, `/flyway-migration`, `/datastore-test`, `/holon-vaadin-test`, `/playwright-test` or
`/coverage-check`. `aiup-core` is vendored from upstream 3.30.1 (commit 46db328) with two local additions
(`business-rules`, `architecture-views`).

| Old command | New |
|---|---|
| `/flyway-migration` | upstream `/flyway-schema` (aiup-flyway); holon-saas folder rules: `holon-persistence/references/holon-saas-migrations.md` |
| `/implement UC-XXX` | `/use-case-implement UC-XXX` → `holon-persistence` → `holon-vaadin-flow-ui` |
| `/jpa-to-holon-domain` | `/holon-persistence` |
| `/datastore-test` | `/holon-persistence-test`, run by `/use-case-test` |
| `/holon-vaadin-test` | `/holon-vaadin-flow-ui-test`, run by `/use-case-test` |
| `/playwright-test` | upstream `/playwright-e2e-test` (aiup-playwright) + `holon-vaadin-flow-ui-test/references/e2e-holon-addendum.md` |
| `/coverage-check` | `/use-case-coverage UC-XXX`, `/test-case-coverage TC-XXX` (agent `uc-coverage-layered`) |
| `/adr` | `/architecture-decision` |
| `/implement-from-html`, `/implement-master-detail`, `/jpa-to-holon-views`, `/specify-from-html`, `/ai-assistant` | unchanged |

## Steps for an existing project
1. Update the plugins (`aiup-core`, `aiup-holon / aiup-holon-vaadin`).
2. Run `/stack`. It discovers the Holon layer skills through their `references/layer.md`; record Service as `–`
   (thin UI + domain: the `BeanDatastoreHelper` service is the transaction boundary) and write an ADR for it.
3. `@UseCase` / `@TestCase` already live in `src/test/java/<base>/traceability/` (no move needed).
4. Run `/use-case-implement UC-XXX` on one implemented use case and check that it reconciles, not duplicates.
5. Session-guards hooks now match `aiup-core:uc-coverage-layered` / `aiup-core:use-case-coverage`: re-run
   `/session-guards` to regenerate `.claude/hooks`.
