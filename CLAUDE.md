# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## Overview

`aiup-vaadin-holon` (repo) is a **Claude Code / GitHub Copilot plugin marketplace** that automates the
AI Unified Process (AIUP) for projects using the **Holon Platform + Vaadin Flow** stack.

This repository **IS the plugin marketplace**. It contains no application source code in `src/`.
All illustrative code lives inside `SKILL.md` / `references/` files as fenced snippets.

## Repository Structure

```
.
├── .claude-plugin/marketplace.json          # marketplace manifest
├── aiup-core/                               # stack-agnostic core methodology and skills
│   ├── .claude-plugin/plugin.json
│   ├── .mcp.json                            # context7 only
│   ├── agents/                              # spec-reviewer, uc-coverage-layered (vendored from upstream)
│   └── skills/                              # VENDORED from AI-Unified-Process/marketplace aiup-core 3.30.1 (46db328):
│                                            #   requirements, entity-model, use-case-diagram, business-process, use-case-spec,
│                                            #   open-questions, test-case, architecture-decision, spec-review, acceptance-protocol,
│                                            #   release-notes, next, user-guide, reverse-engineer,
│                                            #   stack, use-case-implement, use-case-test, use-case-coverage,
│                                            #   test-case-implement, test-case-coverage
│                                            # LOCAL additions: business-rules (GR-NNN), architecture-views (4+1)
├── aiup-holon/                              # Holon persistence layer + shared rules + harness
│   ├── .claude-plugin/plugin.json           # depends on aiup-core
│   ├── .mcp.json
│   ├── rules/
│   │   ├── holon-stack.md                   # dependency allow/ban list + idioms + holon-saas multi-tenancy
│   │   ├── country-variation.md             # where country-dependent rules live (GR-NNN, per country)
│   │   ├── harness.md                       # the four layers + where a new rule belongs
│   │   └── mcp-servers.md
│   └── skills/
│       ├── holon-flyway-schema/             # Migration layer: holon-saas schema per tenant + generator (copy of flyway-schema)
│       ├── holon-persistence/               # Persistence layer (domain, Model, service)
│       ├── holon-persistence-test/          # Persistence test layer
│       ├── traceability-sensors/            # spec ↔ code link, enforced by JUnit
│       ├── architecture-rules/              # holon-stack.md enforced by ArchUnit
│       └── session-guards/                  # .claude/hooks — evidence before a turn ends
├── aiup-flyway/  aiup-playwright/            # vendored upstream layer plugins (migration, E2E; 46db328)
└── aiup-holon-vaadin/                       # Holon + Vaadin Flow UI layer
    ├── .claude-plugin/plugin.json           # depends on aiup-core, aiup-holon
    ├── .mcp.json                            # context7, Vaadin, JavaDocs, Playwright (no jOOQ/Karibu)
    └── skills/
        ├── holon-vaadin-flow-ui/            # UI layer: Holon Vaadin views
        ├── holon-vaadin-flow-ui-test/       # UI test layer (Browserless)
        ├── holon-vaadin-e2e-test/           # E2E layer (Playwright, Java)
        ├── implement-from-html/  implement-master-detail/  jpa-to-holon-views/   # Holon extras
        ├── entity-flow-views/               # /entity-flow-views <Entity> — list -> detail (category tabs) -> sheet/form via iyen-core screen builders
        ├── specify-from-html/               # /specify-from-html <file> — specs + migrations, no code/tests
        └── ai-assistant/                    # /ai-assistant UC-XXX (free vaadin-ai-core-flow + Holon Datastore)
```

The layer skills are not run directly in a normal flow: `/stack` records them in
`docs/architecture/stack.md` (Migration → `holon-flyway-schema`, Persistence → `holon-persistence`,
Service → `–` (thin UI + domain, record an ADR), UI → `holon-vaadin-flow-ui`, E2E → `holon-vaadin-e2e-test`), then
`/use-case-implement` and `/use-case-test` run them. The deprecated combined-plugin commands
(`/implement`, `/flyway-migration`, `/datastore-test`, `/holon-vaadin-test`, `/playwright-test`, `/coverage-check`)
no longer exist; see `docs/migration.md`.

## Plugin Architecture

### Two-layer design

- **aiup-core** — stack-agnostic methodology: from vision to use case specification.
- **aiup-holon** (persistence layer, rules, harness) and **aiup-holon-vaadin** (UI layer) — stack-specific layer plugins for Holon Platform + Vaadin Flow.

### The harness

The construction skills form a four-layer harness — **Guides** (prose) →
**Sensors** (JUnit/ArchUnit) → **Guards** (`.claude/hooks`) → **Backstop**
(CI). The dividing line, and where a new rule belongs, is in
`aiup-holon/rules/harness.md`:

> If a rule can be checked by reading the repository, it is a test.
> Only a rule about what happened during a session is a hook.

`**Status:** Done` is an executable assertion that switches a coverage sensor
on, not a label. Referential integrity is checked for *every* spec; coverage
only for specs whose status claims completion.

### Marketplace configuration

`marketplace.json` defines three plugins: `aiup-core`, `aiup-holon` and `aiup-holon-vaadin`.

## AI Unified Process Workflow

### Core (stack-agnostic)

| Phase        | Skill              | Description                                      |
|--------------|--------------------|--------------------------------------------------|
| Inception    | `/requirements`    | Generate requirements from `docs/vision.md`      |
| Elaboration  | `/entity-model`    | Create entity model with Mermaid ER diagram      |
| Elaboration  | `/use-case-diagram`| Generate PlantUML use case diagrams              |
| Elaboration  | `/business-process`| Model BPMN 2.0 business processes connecting use cases (`docs/processes/BP-NNN-*.bpmn`) |
| Elaboration  | `/architecture-views` | Write the 4+1 views in `docs/architecture/` + the index |
| Construction | `/use-case-spec`   | Write detailed use case specifications           |
| Any          | `/open-questions`  | Track unresolved behavior and assumptions in `docs/open_questions.md` |
| Construction | `/business-rules`  | Maintain the shared `GR-NNN` rule catalogue (`docs/business_rules.md`) |
| Construction | `/test-case`       | Write an end-to-end test case (TC-*) chaining several use cases |
| Any          | `/architecture-decision`             | Record an architecture decision as `ADR-NNN-*.md`, optionally linked to an NFR/constraint |
| Any          | `/spec-review`     | Read-only check that `docs/` is internally consistent (dangling ids, blocking open questions, contradictions) |
| Transition   | `/acceptance-protocol` | Run a user acceptance round in `docs/acceptance/` and propose use cases for `Done` |
| Transition   | `/release-notes`   | Write user-facing release notes from the specifications since the last Git tag |
| Transition   | `/user-guide`      | Write or update `docs/user_guide/` from `Tested`/`Done` use case specifications |
| Any          | `/next`            | Read-only: names the next command for the project's current state |
| Any          | `/reverse-engineer`| Recover use case diagram + specs + entity model from existing code |

### Holon / Vaadin (stack-specific)

| Phase        | Skill                    | Description                                                      |
|--------------|--------------------------|------------------------------------------------------------------|
| Construction | `/stack`                 | Record layers and the Holon skill per layer in `docs/architecture/stack.md` (core) |
| Construction | `/use-case-implement UC-XXX` | Orchestrator (core): runs `holon-flyway-schema` → `holon-persistence` → `holon-vaadin-flow-ui` |
| Construction | `/holon-flyway-schema` | Layer: Flyway migrations for holon-saas (schema per tenant, generator). Upstream `/flyway-schema` (aiup-flyway) is vendored for non-saas projects |
| Elaboration  | `/holon-entity-model`  | Use instead of core `/entity-model` once `docs/entity_model.md` exists (and for holon-saas): audit columns on every entity (`version` Long), `**Schema:** platform`, framework entities, validated by script |
| Construction | `/native-look UC-XXX`   | Native iOS/Android look of mobile views by fixing framework CSS, never view by view |
| Construction | `/holon-persistence`     | Layer: JavaBean, BeanPropertySet Model, `BeanDatastoreHelper` service |
| Construction | `/holon-vaadin-flow-ui`       | Layer: Holon Vaadin views, Holon Auth guards |
| Construction | `/implement-from-html`   | Infer entities, roles, Holon Vaadin components from an HTML mockup |
| Elaboration  | `/specify-from-html`     | From an HTML mockup: vision (only if needed), requirements, entity model, use case diagram + specs, shared rules, open questions, Flyway migrations — no code, no tests |
| Construction | `/ai-assistant UC-XXX`   | Add an AI-powered chat assistant (free `vaadin-ai-core-flow`: `AIOrchestrator`, `MessageList`/`MessageInput`, `SpringAILLMProvider`) backed by a Holon `Datastore` custom `AIController`/`DatabaseProvider`; no commercial AI controllers |
| Construction | `/holon-persistence-test UC-XXX` | JUnit 5 + Testcontainers Postgres + Flyway + Holon Datastore integration tests |
| Construction | `/holon-vaadin-flow-ui-test UC-XXX` | Server-side Vaadin Browserless unit tests (vaadin-testbench-unit-junit) |
| Construction | `/holon-vaadin-e2e-test` | Layer: Playwright (Java) browser E2E for Holon Vaadin views |
| Construction | `/traceability-sensors`  | Install the JUnit sensors that fail the build when `docs/` and the tests disagree |
| Construction | `/architecture-rules`    | Turn `holon-stack.md` into ArchUnit rules (banned imports, injection, layers, test naming) |
| Transition   | `/use-case-coverage UC-XXX` | Read-only audit of whether a UC/TC is really covered, before its `Status:` claims `Done` |
| Transition   | `/session-guards`        | Install `.claude/hooks` — no turn ends, and no `Status:` is raised, without evidence |

## The Holon-only Rule (enforced in every construction SKILL.md)

- **Domain:** plain JavaBean with `@DataPath` / `@Identifier` — **never** `PropertyBox`
- **Property set:** `BeanPropertySet<T>` — never raw `PropertySet`
- **Persistence:** Holon **JPA** `Datastore` through `BeanDatastore` and `BeanDatastoreHelper` (starter `holon-datastore-jpa-spring-boot`); raw Spring Data JPA or `EntityManager` only when `BeanDatastoreHelper` cannot express it, justified inline. The JDBC datastore is not used.
- **UI:** `Input.*`, `PropertyListing`, `PropertyForm`, `form.setBean()` / `form.getBean()`
- **Security:** Holon Auth (`AuthContext`, `Realm`, `Authenticator`, `@Authenticate`, `@RolesAllowed`, `Permission`) — not Spring Security, except the named `holon-saas` carve-out in `rules/holon-stack.md`
- **DI:** prefer Holon `Context`; `@Autowired` is banned — inject via constructors
- **Spring stereotype:** `@SpringBootApplication` always permitted; `@Service` / `@Component` / `@Repository` allowed only when a class needs Spring lifecycle (`@Transactional`, `@EventListener`, `@Scheduled`)
- **UI source:** every component and every style comes from the Holon Vaadin Flow library (`holon-vaadin-flow`, `iyen-core`). No raw Vaadin core component (`com.vaadin.flow.component.*`), no new component class, no CSS written, no colour/font/spacing hard-coded in Java. When the library cannot express a UI need, **stop and ask the developer**; the gap is closed in the library, not the application, and a `// FALLBACK:` comment is not the way out (see `rules/holon-stack.md`, "UI source")
- **Fallback policy (non-UI only):** Spring or JPA types are allowed only when Holon has no equivalent, justified inline with `// FALLBACK: no Holon equivalent for <thing>`; a lower-level *Holon* primitive (for example `PropertyForm` instead of `EntityFormPanel`) needs `// FALLBACK: <preferred component> cannot express <thing>`

## Contribution Guidelines

- Do **not** add an `src/` directory — this repo is the plugin, not an application.
- When adding a new skill, mirror the YAML frontmatter format: `name` + `description` for auto-triggering.
- Every construction `SKILL.md` must contain a **Constraints** section listing the allow/ban list.
- Bump `aiup-holon/.claude-plugin/plugin.json` version when making skill changes.

## Verification Checklist

Run these checks after any structural change:

```sh
# 1. PropertyBox must never be presented as the domain model. It legitimately
#    appears in three kinds of place: the ban lists, the ArchUnit rule that
#    enforces the ban, and the few Datastore APIs that genuinely return one
#    (multi-table joins, PropertyInputGroup.getValue()). Enforcement in a
#    generated project is ArchitectureTest.noDynamicPropertyContainerOutsideFallback;
#    this check only looks for a skill telling the agent to model a domain with it.
git grep -n 'PropertyBox' aiup-holon/ aiup-holon-vaadin/ \
  | grep -iE 'domain model|instead of (a )?bean|as the (primary )?(data|domain)' \
  | grep -viE 'use (the )?.?Bean|never|banned|instead\.|— use'
# → should return NO hits

# 2. Every construction SKILL.md has a Constraints section
grep -rL 'Constraints' aiup-holon/skills/ aiup-holon-vaadin/skills/

# 3. marketplace.json is valid JSON
python3 -c "import json; json.load(open('.claude-plugin/marketplace.json'))"

# 4. BeanPropertySet in bean-model.md
grep -l 'BeanPropertySet' aiup-holon/skills/holon-persistence/references/bean-model.md

# 5. AuthContext in security-patterns.md
grep -l 'AuthContext' aiup-holon-vaadin/skills/holon-vaadin-flow-ui/references/security-patterns.md

# 6. The commercial Vaadin AI extensions must never be referenced as an allowed dependency
#    (the ai-assistant skill uses the free vaadin-ai-core-flow only)
git grep -n 'vaadin-ai-extensions-flow' aiup-holon/ aiup-holon-vaadin/ | grep -viE 'BANNED|banned|commercial|MUST NOT|not be used|never|\bno\b'
# → should return NO hits

# 7. Every construction SKILL.md (including ai-assistant) has a Constraints section
grep -rL 'Constraints' aiup-holon/skills/*/SKILL.md aiup-holon-vaadin/skills/*/SKILL.md
# → should return NO hits

# 8. Every reference linked from a SKILL.md actually exists. Links may be
#    relative to a sibling skill (../other-skill/references/x.md), so resolve
#    the path rather than assuming it is local.
for f in aiup-holon/skills/*/SKILL.md aiup-holon-vaadin/skills/*/SKILL.md aiup-core/skills/*/SKILL.md; do
  grep -oE '(\.\./[A-Za-z0-9._-]+/)*references/[A-Za-z0-9._-]+\.md' "$f" | sort -u | while read -r r; do
    [ -f "$(cd "$(dirname "$f")" && cd "$(dirname "$r")" 2>/dev/null && pwd)/$(basename "$r")" ] \
      || echo "MISSING: $f -> $r"
  done
done
# → should return NO hits

# 9. The sensor class list in the hooks matches the classes the skills install
grep -o 'AIUP_SENSORS=.*' aiup-holon/skills/session-guards/references/hooks.md
# → must name exactly: ArchitectureTest TestLayerConventionsTest SourceConventionsTest
#   UseCaseTraceabilityTest TestCaseTraceabilityTest BusinessRuleTraceabilityTest

# 10. No skill still emits the old, untraceable test names
git grep -nE 'class [A-Z][A-Za-z0-9]*E2ETest' aiup-holon/skills/
# → should return NO hits: E2E tests are *IT, named TC<NNN>… or UC<NNN>…

# 11. The CI backstop is documented and wired. CI must run the sensors, and must
#     never skip a run because only docs/ changed — a renamed flow heading is the
#     most likely way to break traceability, so the only `paths-ignore` in the
#     reference is the one explicitly labelled as wrong.
CI=aiup-holon/skills/traceability-sensors/references/ci.md
grep -q 'groups=sensor' "$CI" && echo "ok: CI runs the sensors"
[ "$(grep -c 'paths-ignore' "$CI")" = 1 ] && grep -q '# WRONG' "$CI" \
  && echo "ok: the only paths-ignore is the counter-example"

# 12. The asserting-status vocabulary agrees everywhere it is stated. The real
#     definition is CLAIMS_COMPLETE/CLAIMS_AUTOMATED in sensors.md and
#     aiup_asserting_status in hooks.md; the prose must not invent values.
#     (Values outside the templates' vocabularies are the usual drift.)
grep -n 'Set.of("Done", "Tested")' aiup-holon/skills/traceability-sensors/references/sensors.md
grep -n 'Done | Tested | Automated' aiup-holon/skills/session-guards/references/hooks.md
git grep -nE '`(Specified|In Progress)`' -- '*.md' \
  | grep -vE 'implement-from-html|implement-master-detail|demo-data'
# → the first two must match; the third must return NO hits
```
