---
name: use-case-diagram
description: >
  Creates or updates PlantUML use case diagrams defining actors, use cases,
  and their relationships from requirements. Use when the user asks to
  "create a use case diagram", "draw a UML diagram", "map actors to use cases",
  "generate a .puml file", or mentions PlantUML, use case overview, actor
  diagram, or system use cases.
---

# Use Case Diagram

## Prerequisites

Before starting, verify that `docs/requirements.md` exists in the project.

If it is missing, **stop** and tell the user:
> "`docs/requirements.md` not found. Run `/requirements` first, then re-run `/use-case-diagram`."

Do not attempt to infer or recreate the requirements document.

## Instructions

Create or update the PlantUML use case diagram at `docs/use_cases.puml` based on `docs/requirements.md`.

## DO NOT

- Create diagrams without reading the requirements first
- Use non-standard PlantUML syntax
- Include implementation details in use case names

## Template

```plantuml
@startuml Use Cases Overview
left to right direction

actor "User" as user
actor "Administrator" as admin

rectangle "System Name" {
    usecase "UC-001\nDescription" as UC001
    usecase "UC-002\nDescription" as UC002
    usecase "UC-003\nDescription" as UC003
}

admin --> UC001
user --> UC002
user --> UC003

@enduml
```

## Conventions

- Each use case has a unique id and a description
- Use Case ID: UC-{3-digit} (UC-001, UC-002, ...)
- Each use case should trace to at least one functional requirement
- Add notes sparingly, only where relationships need clarification

## Ordering IDs: lifecycle order, not discovery order

`UC-NNN` order is read by humans and by `/implement` as the build order, so a
use case must never get a lower ID than a use case it depends on. Do **not**
number use cases in the order they appear in requirements, screens or mockups
(a list screen is usually seen first, yet *Search* is meaningless before
*Create*).

Assign IDs per business entity, parent entities before child entities, in this
lifecycle order:

| # | Phase | Examples |
|---|---|---|
| 1 | Configure — settings or reference data the entity needs | *Configure Customer Numbering* |
| 2 | Create | *Create Customer*, *Register Account* |
| 3 | Find | *Search Customers*, *Export Customer List* |
| 4 | View | *View Customer 360* |
| 5 | Change | *Edit Customer*, *Add Customer Address*, *Upload Customer File* |
| 6 | Act on an existing record | *Duplicate Customer*, *Send Message*, *Approve Bill* |
| 7 | Output | *Print*, *Export*, *Download* |
| 8 | End of life | *Archive*, *Delete* |

Dependency beats phase: if use case B's preconditions need data or state that
use case A produces, A gets the lower ID. Within a phase, keep the order of the
FRs they trace to.

**Adding use cases to an existing diagram.** IDs become stable once anything
outside `docs/use_cases*` refers to them (code, tests, `docs/test_cases/`,
commit messages). Before appending, check whether a new use case belongs
*before* existing ones (typically a *Create* or *Configure* arriving after
*Search*/*View*):

- If every existing use case is `**Status:** Draft` and no file under `src/`
  or `docs/test_cases/` mentions a `UC-NNN`, **propose** a renumbering into
  lifecycle order and apply it only after the user confirms. Rename the files
  and update every reference in `docs/` (diagram, specs, `Traces to`, step
  cross-references, `docs/business_rules.md`, `docs/open_questions.md`,
  `docs/requirements.md`). Keep `BR-NNN`, `GR-NNN`, `FR-NNN` and `OQ-NNN` IDs
  unchanged — only `UC` IDs move.
- Otherwise append after the highest ID, and make the dependency explicit in
  the new and dependent use cases' Preconditions (see `/use-case-spec`).

## Workflow

1. Read the requirements at `docs/requirements.md`
2. Read existing diagram at `docs/use_cases.puml` (if exists)
3. Identify actors and use cases from requirements
4. Create/update the PlantUML use case diagram
5. Validate the diagram:
    - Each use case traces to at least one functional requirement in `docs/requirements.md`
    - All actors are connected to at least one use case
    - Use case IDs follow the UC-{3-digit} convention
    - IDs follow lifecycle order: no use case depends on one with a higher ID
      (see "Ordering IDs"), and use cases are declared in the diagram in ID order
    - PlantUML syntax is valid (no missing `@enduml`, proper arrow syntax)
6. Hand off: `/use-case-spec UC-XXX` to specify each use case; `/business-process`
   can also model right after this step when a use case hands over to another,
   waits for an event, or runs in parallel with one — it needs only this diagram
   and the requirements, not the specifications.
