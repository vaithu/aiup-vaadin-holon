<!--
Adapted from the AI Unified Process marketplace (AI-Unified-Process/marketplace,
aiup-core/skills/spec-review), trimmed to the artifacts this repo's aiup-core
skills actually produce: no glossary.md, no module-split diagrams, no
Mockup/API contract lines. Re-check this list whenever a core skill's document
format changes.
-->

# Spec Review Checklist

## Part A — Deterministic

Read the documents in scope and check each row below. `path:line` is the file and
line the finding belongs to; `0` means the finding concerns the whole file.

| Severity | Check               | Rule                                                                                                   | Fix with |
|----------|---------------------|----------------------------------------------------------------------------------------------------------|----------|
| error    | `SPEC_MISSING`      | A use case named in `docs/use_cases.puml` has no `docs/use_cases/UC-XXX-*.md`                            | `/use-case-spec` |
| error    | `NOT_IN_DIAGRAM`    | A specification (not `Obsolete`) whose use case is not in `docs/use_cases.puml`                          | `/use-case-diagram` |
| error    | `DUPLICATE_ID`      | A `UC-`, `TC-`, `FR-`/`NFR-`/`C-`, `GR-`, `OQ-`, or `ADR-` id is used twice                                | the owning skill |
| error    | `DANGLING_REF`      | An id in a `**Requirements:**` line, a `Realizes [GR-NNN...]` link, a use case link in a test case's Flow table, the `**Element:**` of an open question, or an ADR's `Affects`/`Amends` field points at nothing | the owning skill |
| error    | `OQ_BLOCKING`       | A use case or test case at `Tested` or `Done`/`Automated` while a blocking open question on it (or on a requirement it links) is `Open` or `Answered`                                                       | `/open-questions`, `/use-case-spec` |
| error    | `OQ_INVALID`        | An open question entry missing `**Element:**`, `**Raised by:**`, `**Blocking:**`, or `**Status:**`; an unknown status; `Blocking` other than Yes/No; `Answered` without `**Answer:**`; `Resolved` without a working `**Resolved in:**` link; `Withdrawn` without a reason | `/open-questions` |
| warning  | `FR_UNCOVERED`      | An `FR`/`NFR`/`C` (not `Deferred` or `Rejected`) that no active use case's `**Requirements:**` line names  | `/use-case-spec` (or note it as system-wide, see §10 below) |
| warning  | `REQ_STATUS_DRIFT`  | A requirement's `Status` column in `docs/requirements.md` disagrees with what the use cases linking it imply (every linking use case `Done` → `Verified`; at least one `Implemented` or later → `Implemented`; none → `Open`/`In Progress`) | `/requirements` |
| warning  | `BR_DUPLICATE`      | Two use cases state the same rule in different words instead of one owning it and the other citing `Realizes [GR-NNN...]` | `/business-rules` |
| warning  | `ADR_INVALID`       | An ADR without `**Status:**`/`**Date:**`, a status other than `Proposed`/`Accepted`/`Superseded by ADR-NNN`/`Deprecated`/`Rejected`, or `Superseded by` without the ADR existing and pointing back (`Amends` or a note) | `/adr` |
| warning  | `ADR_UNLINKED`      | `docs/requirements.md` has `NFR-`/`C-` rows and an ADR's `**Requirements:**` line is missing, empty, or names only `FR-` ids | `/adr ADR-XXX link NFR-YYY` |
| error    | `BPMN_UNMAPPED`     | A `docs/processes/BP-*.bpmn` activity (`<bpmn:userTask>`/`<bpmn:serviceTask>` name `UC-XXX ...`) whose `UC-XXX` is not a use case of `docs/use_cases.puml`, or is `Obsolete` | `/business-process BP-XXX` |
| warning  | `WEAK_WORD`         | A vague or optional word in a use case, test case, or requirement row — "fast", "appropriate", "etc.", "and/or", "should", "user-friendly", "as needed" | the owning skill |
| info     | `NO_TRACEABILITY`   | No use case has a `**Requirements:**` line, so `FR_UNCOVERED` is not checked                              | `/use-case-spec` |
| info     | `UC_NO_REQUIREMENT` | `docs/requirements.md` exists and other use cases carry `**Requirements:**` lines, but this one has none  | `/use-case-spec` |
| info     | `UC_UNUSED_BY_TC`   | Test cases exist, but none of them includes this use case (an `Obsolete` test case does not count)        | `/test-case` |

Skip a row whose input document does not exist in the project (no ADRs → skip
`ADR_INVALID`/`ADR_UNLINKED`; no `docs/processes/*.bpmn` → skip `BPMN_UNMAPPED`; no
`**Requirements:**` lines anywhere → report `NO_TRACEABILITY` once and skip
`FR_UNCOVERED`/`REQ_STATUS_DRIFT`/`UC_NO_REQUIREMENT`).

## Part B — Semantic (delegate to the `spec-reviewer` subagent)

Each check names what to look for, where, and how to tell a finding from a false
alarm. Severity is `warning` when the defect would make an implementation or test
wrong, `info` when it only makes the specification harder to read. Never `error` —
Part B is advice, Part A is the gate.

### 1. Contradictions

Business rules across all use cases; a rule against its own use case's Main Success
Scenario or alternative flows; a rule against an NFR or constraint in
`docs/requirements.md`. Two statements contradict when no system can satisfy both
for the same input (different limits for the same quantity, a state one use case
allows and another forbids). Different rules for different actors or states are not
a contradiction — check the conditions first. Report on the later rule, name the
other one (`UC-009 BR-001`).

### 2. Duplication in other words

The same rule written differently in two use cases instead of lifted into
`docs/business_rules.md` as a `GR-NNN` (the lint's `BR_DUPLICATE` catches identical
text; this catches the paraphrase). `warning` when the wordings could be read
differently, `info` when equivalent.

### 3. Wrong level

A step, alternative flow, or business rule that names UI detail (colors, button
labels, widget types) or technical detail (table/column names, HTTP verbs, SQL,
class names) instead of the business action. Also judge the use case as a whole:
*is this a complete goal the primary actor would recognize as valuable?* A
subfunction ("Validate Input") or a summary spanning several sittings ("Manage
Flight Operations") is not one use case — name the goal it belongs to, or the
business process (`/business-process`) that connects the split use
cases. A "Manage <business object>" use case where one actor creates/changes/removes
one object in one sitting is a legitimate user goal. `warning` for a technical step
modeled as its own use case, `info` otherwise.

### 4. Completeness

A step that can fail (validation, lookup, external call, concurrent change) without
an alternative flow whose trigger references it (`(step N)`); a failure
postcondition that is not a minimum guarantee true for every unsuccessful end; a
precondition nothing establishes; a business rule no step or flow applies; a Main
Success Scenario that does not lead from the `**Trigger:**` to the `**Goal:**`.
`warning`.

### 5. Testability

A rule, postcondition, or linked NFR/constraint that a test cannot set up input for
and decide pass/fail from ("the system handles large volumes", "data is kept
secure") — suggest the measurable version. Then judge the use case as a whole: every
path (main scenario, each alternative flow) must end in an observable result, and
every business rule must have a path that exercises it. `warning`.

### 6. Ambiguity

Passive voice hiding who acts; unclear quantities ("some", "several", "up to date");
pronouns with two referents; an undefined domain term used with business meaning.
`info`, `warning` when the two readings lead to different behavior.

### 7. Entity model consistency

Skip when there is no `docs/entity_model.md`. Data a use case reads, shows, or
records that matches no entity or attribute; a rule implying a constraint the model
contradicts (a rule says "optional", the model says a mandatory column); a
relationship a flow relies on that the model does not have. `warning`.

### 8. Trigger and preconditions

The Overview's `**Trigger:**` is a state written as an event ("Flight data is
available" belongs in Preconditions); a precondition that is actually an event or
actor action (it is the trigger, or step 1); a precondition established or checked
during the use case itself rather than a stable state the use case rests on.
`warning` for a state-as-trigger or event-as-precondition, `info` otherwise.

### 9. Actors

The `**Primary Actor:**`/`**Secondary Actors:**` lines against the steps and
`docs/use_cases.puml`. "System" or a generic "User" as primary actor when the
project distinguishes roles; several primary actors who pursue different goals
(that is two use cases); a role or external system that acts in a step but is
listed as neither primary nor secondary actor. `warning` for "System" as primary
actor and for a missing external system, `info` otherwise.

### 10. Non-functional requirements and constraints

Skip when `docs/requirements.md` has no NFRs/constraints. Compare the
`**Requirements:**` line against the NFR/C catalog by topic (a max-length NFR for a
field this use case writes; a data-protection NFR and a use case recording personal
data) — report a matching id that is missing. Report the opposite too: a listed NFR
or constraint stating a system-wide quality no single use case's test could observe
(uptime, throughput, encryption in transit) — recommend removing it from the use
case and covering it with an ADR and a system-level check instead. `info`, `warning`
when the missing id sets a limit a test would check.

### 11. Architecture decisions

Skip when the project has no ADRs. Two `Accepted` ADRs that cannot both hold; an
`Accepted` ADR whose Decision breaks a constraint it does not reference. `warning`
for two contradicting `Accepted` ADRs or a broken constraint, `info` otherwise. Fix
with `/adr` or `/requirements`.
