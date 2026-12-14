# aiup-holon-vaadin

UI layer of the Holon + Vaadin Flow stack for the AI Unified Process. Layer skills: `holon-vaadin-flow-ui`,
`holon-vaadin-flow-ui-test` (E2E: upstream `/playwright-e2e-test` from `aiup-playwright`, plus
`holon-vaadin-flow-ui-test/references/e2e-holon-addendum.md`). Extras: `implement-from-html`,
`implement-master-detail`, `jpa-to-holon-views`, `specify-from-html`, `ai-assistant`.
Requires `aiup-core`, `aiup-holon` (rules, persistence layer), `aiup-flyway`, `aiup-playwright`.
Run via `/stack` → `/use-case-implement` → `/use-case-test`.
