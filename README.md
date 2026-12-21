# AIUP for Holon Platform + Vaadin Flow

This repository is a **Claude Code / GitHub Copilot plugin marketplace** for
the [AI Unified Process (AIUP)](https://unifiedprocess.ai). It pairs
stack-agnostic AIUP planning and specification skills with construction skills
focused on **Holon Platform + Vaadin Flow**.

AIUP is spec-first: capture the product intent and behavior before generating
application code, then keep the implementation and tests aligned with those
artifacts. The marketplace includes skills for authoring the artifacts,
building a Holon application from them, and adding executable checks that
detect drift.

> **Scope:** this repository contains the plugins and a small worked CRM demo.
> It is not itself a Holon application template. The `demo/crm-minimal/`
> directory is the example application.

## Install the plugins

In Claude Code or GitHub Copilot Chat, add the marketplace and install both
plugins:

```text
/plugin marketplace add vaithu/aiup-vaadin-holon
/plugin install aiup-core
/plugin install aiup-vaadin-holon
```

`aiup-core` provides the stack-agnostic AIUP process. `aiup-holon`, `aiup-holon-vaadin`
provides Holon/Vaadin application construction, testing, and enforcement
skills. Use both for the complete workflow.

## AIUP workflow for a Holon application

Start in the **application project**, where the skills read and write `docs/`,
`src/`, and test files. The project should have a `docs/vision.md` describing
the product, its users, and its goals.

### 1. Capture intent and shape the domain

| Skill | Produces |
|---|---|
| `/requirements` | `docs/requirements.md` — functional requirements, measurable non-functional requirements, and constraints |
| `/entity-model` | `docs/entity_model.md` — a Mermaid ER diagram and entity attributes |
| `/use-case-diagram` | `docs/use_cases.puml` — actors and use cases |
| `/business-process [BP-XXX]` | `docs/processes/BP-NNN-*.bpmn` — BPMN 2.0 models connecting use cases into end-to-end business journeys |
| `/architecture-views` | `docs/architecture/` — the 4+1 architecture views and an index for agents and contributors |

The entity model and use-case diagram both derive from the requirements.
Architecture views capture how the agreed use cases should be built; they
should not duplicate business behavior from the use-case specifications.

### 2. Specify behavior before implementing it

Use `/use-case-spec UC-XXX` to create one detailed specification per use case
in `docs/use_cases/`. A specification describes its actors, preconditions,
main and alternative flows, postconditions, and business rules. Treat these
specifications as the source of truth for application behavior.

Use `/business-rules` after use cases exist to consolidate rules shared across
use cases into `docs/business_rules.md`. Use `/test-case UC-XXX UC-YYY` to
describe an end-to-end journey across use cases in `docs/test_cases/`. When a
use case hands over to another role, waits for an event, or runs in parallel
with one, model the connecting flow with `/business-process` right after
`/use-case-diagram` — it needs only the diagram and the requirements, and its
BPMN model is what `/test-case` derives a journey per path from.

Use `/open-questions` whenever the documents leave an important decision
unanswered or conflict. It maintains `docs/open_questions.md` with permanent
`OQ-NNN` IDs and Open, Answered, Resolved, or Withdrawn status. A blocking
question pauses only the work that depends on its answer; do not guess an
expected behavior or mark the question Resolved until the answer is reflected
in the authoritative requirement or use-case specification.

Not sure what to run next? `/next` reads the state of `docs/` (missing
documents, use-case and test-case statuses, blocking questions, the last Git
tag) and names the next command with its reason. It is read-only and never
runs the command itself.

Use `/architecture-decision "<decision>"` for architectural decisions that could reasonably have
gone another way. ADRs are stored under `docs/architecture/adr/` and preserve
the rationale; business rules belong in requirements, use cases, or the shared
business-rule catalogue instead.

Before handing a use case to construction, run `/spec-review UC-XXX` (or with
no id, the whole project). It is read-only: it checks the specifications
against each other — dangling `FR-`/`NFR-`/`C-` ids in a use case's optional
`**Requirements:**` line, duplicate or unresolved ids, blocking open
questions on a use case claiming `Tested` or `Done`, weak wording — and then
delegates a second, semantic pass (contradictions, wrong level, ambiguity,
missing alternative flows) to the read-only `spec-reviewer` agent. It never
edits a document; fix its findings with the skill that owns the file.

### 3. Build from the specifications with Holon

For a new feature, follow this order:

1. `/flyway-schema` creates the schema migration from
   `docs/entity_model.md`.
2. `/use-case-implement UC-XXX` reads the use-case specification and entity model and
   creates the feature's domain model, persistence, view, and security wiring.
3. Use `/holon-persistence-test UC-XXX` for persistence behavior and
   `/holon-vaadin-flow-ui-test UC-XXX` for server-side Vaadin view behavior.
4. Create an end-to-end journey with `/test-case`, then implement it with
   `/holon-vaadin-e2e-test TC-XXX`.

The database schema comes before Java model code so the bean property paths and
database columns stay aligned. If a mockup is the starting point,
`/implement-from-html <file>` can help infer the feature artifacts, and
`/specify-from-html <file>` produces only the specifications and migrations so
they can be reviewed before any code is written. The
`/holon-persistence` and `/jpa-to-holon-views` skills are migration aids for
existing JPA entities and views, not the default path for new features.
`/ai-assistant UC-XXX` is an optional skill for adding a chat assistant backed
by the use case's Holon Datastore data.

### 4. Verify traceability and coverage

When the project is ready for enforcement, install the harness:

- `/traceability-sensors` installs `@UseCase` / `@TestCase` annotations and
  three JUnit sensors for use-case flows and business rules, test-case
  journeys, and shared business-rule links.
- `/architecture-rules` turns the Holon stack conventions into ArchUnit and
  source-level checks.
- `/use-case-coverage UC-XXX` or `/use-case-coverage TC-XXX` audits whether the tests
  meaningfully cover the spec before its status claims completion.
- `/session-guards` installs Claude Code hooks that require fresh verification
  evidence during a session. CI remains the backstop for all contributors.

The sensors check referential integrity for specifications regardless of
status. Completion statuses assert coverage: use-case `Done` / `Tested` and
test-case `Automated` require the corresponding test coverage. Run the
coverage audit before raising a status; do not remove a scenario just to make
a check pass.

### 5. Accept and close (Transition)

`Tested` means the automated tests pass; `Done` means the people who asked for
the use case accepted it. Use `/acceptance-protocol` to create a round's
checklist in `docs/acceptance/<round>.md` from the test cases and use cases
ready for acceptance, record what a tester reports, and close the round. On
close, the skill proposes for `Done` every use case that is `Tested`, has
every acceptance row `Pass`, and has no blocking open question, and asks for
confirmation — it never sets `Done` on its own. For a use case closing a
round, run `/use-case-coverage UC-XXX` first: a passed acceptance row shows a
tester saw the right screen, not that the test behind it asserts anything.

Once use cases reach `Done`, `/release-notes <version>` compares the
specifications at the last Git tag with the working tree and writes
`docs/release-notes.md` from what changed — new, changed, and removed use
cases, and requirements delivered — in plain terms for the people who use the
system, never from commit messages.

Use `/user-guide` to write or update `docs/user_guide/` from the use case
specifications: one chapter per primary actor, one task section per `Tested`
or `Done` use case, written in the second person. It keeps sections the team
added by hand and never invents a screen or menu path the specification does
not name.

In a generated Maven project, run:

```sh
mvn -q test -Dgroups=sensor   # Fast traceability and architecture checks
mvn test                     # Surefire tests, including browserless tests
mvn verify                   # Full verification, including Failsafe / Playwright *IT tests
```

The sensor group is intended to run quickly without Docker. The full test and
verification commands may require Docker when the generated project uses
Testcontainers. Follow that project's build and testing documentation.

## Holon construction conventions

The construction plugin is deliberately opinionated. It prioritizes Holon
idioms over raw Vaadin or Spring alternatives:

- **Domain model:** plain JavaBeans using Holon `@DataPath` / `@Identifier`
  metadata and a typed `BeanPropertySet<T>`; not `PropertyBox`.
- **Persistence:** Holon `Datastore` and `BeanDatastoreHelper`, with Flyway
  owning the schema. JPA is a justified fallback only where Holon JDBC cannot
  express the required query.
- **UI:** Holon Vaadin Flow screen builders and components (`Components.entityList/entityDetail/entityForm`,
  `ListingBundle`, `EntityFormPanel`). No raw Vaadin components, no new component classes and no CSS written; when
  the library cannot express a need, the agent stops and asks the developer.
- **Security:** Holon Auth, not Spring Security.
- **Dependency injection:** constructor injection; prefer Holon `Context`
  where appropriate. Avoid field injection with `@Autowired`.

See [`aiup-holon/rules/holon-stack.md`](aiup-holon/rules/holon-stack.md)
for the authoritative allow/ban list and
[`aiup-holon/README.md`](aiup-holon/README.md) for stack setup,
plugin skills, and detailed examples.

The stack targets Java 25, Holon Platform 12.x, Vaadin Flow 25.3, and Spring
Boot 4.1.1. Holon 12.x artifacts are built from the
[Holon Vaadin Flow fork](https://github.com/vaithu/holon-vaadin-flow); consult
the stack rules for exact artifact versions and setup requirements.

## Skill reference

### Stack-agnostic AIUP skills (`aiup-core`)

| Skill | Use |
|---|---|
| `/requirements` | Create or update the requirements catalogue from the vision |
| `/entity-model` | Define entities, relationships, and validation rules |
| `/use-case-diagram` | Map actors and use cases in PlantUML |
| `/business-process [BP-XXX]` | Model business processes in BPMN, connecting use cases into end-to-end journeys |
| `/architecture-views` | Document agent-readable 4+1 architecture views |
| `/use-case-spec UC-XXX` | Specify use-case behavior and business rules |
| `/business-rules` | Extract rules shared by multiple use cases |
| `/test-case UC-XXX UC-YYY` | Document a cross-use-case end-to-end journey |
| `/open-questions [OQ-NNN]` | Record, review, and resolve unanswered specification decisions |
| `/architecture-decision "<decision>"` | Record an immutable architectural decision, optionally linked to an NFR/constraint |
| `/spec-review [UC-XXX\|TC-XXX]` | Read-only check that specifications are consistent with each other |
| `/acceptance-protocol` | Run a user acceptance round and propose use cases for `Done` |
| `/release-notes <version>` | Write user-facing release notes from the specifications, not commits |
| `/user-guide [actor\|UC-XXX\|all]` | Write or update the end-user guide from `Tested`/`Done` use case specifications |
| `/next` | Read-only: names the next command for the project's current state |
| `/reverse-engineer` | Recover AIUP artifacts from an existing codebase |

### Holon/Vaadin construction and enforcement (`aiup-holon`, `aiup-holon-vaadin`)

| Skill | Use |
|---|---|
| `/flyway-schema` | Create Flyway migrations from the entity model |
| `/use-case-implement UC-XXX` | Implement a use case with Holon and Vaadin |
| `/implement-from-html <file>` | Infer feature artifacts from an HTML mockup |
| `/specify-from-html <file>` | From an HTML mockup, write every spec doc and the Flyway migrations — no code, no tests |
| `/holon-persistence [EntityName]` | Migrate an existing JPA entity to the Holon domain pattern |
| `/jpa-to-holon-views [EntityName]` | Create responsive Holon/Vaadin views for an existing entity |
| `/ai-assistant UC-XXX` | Add an AI chat assistant with read-only Holon Datastore access |
| `/holon-persistence-test UC-XXX` | Test persistence using JUnit, Testcontainers, and Flyway |
| `/holon-vaadin-flow-ui-test UC-XXX` | Test Vaadin views server-side without a browser |
| `/holon-vaadin-e2e-test UC-XXX` or `/holon-vaadin-e2e-test TC-XXX` | Add browser-based use-case or journey tests |
| `/traceability-sensors` | Install executable spec-to-test traceability checks |
| `/architecture-rules` | Enforce stack and source conventions |
| `/use-case-coverage UC-XXX` or `/use-case-coverage TC-XXX` | Audit meaningful test coverage before asserting completion |
| `/session-guards` | Require verification evidence in Claude Code sessions |

## Repository contents

```text
.
├── .claude-plugin/marketplace.json
├── aiup-core/                 # Stack-agnostic AIUP skills
├── aiup-holon/                # Holon persistence layer, rules, harness
├── aiup-holon-vaadin/         # Holon Vaadin UI layer and extras
├── demo/crm-minimal/          # Worked example application
├── CLAUDE.md                  # Repository contributor guidance
└── README.md
```

The CRM demo is a practical reference for the generated application structure,
the Holon/Vaadin implementation patterns, and the spec-to-code workflow. See
[`demo/crm-minimal/README.md`](demo/crm-minimal/README.md) to run or explore it.

## Contributing

- Keep the core skills stack-agnostic and put Holon-specific construction
  guidance in `aiup-holon/` and `aiup-holon-vaadin/`.
- Every construction skill must include a **Constraints** section and follow
  the allow/ban rules in `rules/holon-stack.md`.
- When changing skills, update the corresponding plugin version and related
  documentation.
- Keep the marketplace focused on plugins and examples; do not add a root
  application `src/` directory.

## License

Apache-2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE) for attribution.
