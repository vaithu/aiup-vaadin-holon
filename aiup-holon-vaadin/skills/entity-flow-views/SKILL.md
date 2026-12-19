---
name: entity-flow-views
description: Declares the list -> detail -> sheet/form flow of one entity (Customers, Quotations, Vehicle, Driver...) with the iyen-core screen builders (EntityListConfigurator, EntityDetailConfigurator, EntityFormConfigurator, SheetConfigurator) so it is polished and responsive at 390 and 320 px, using no new CSS and no new component. Use when the user asks for "the screens of <entity>", "list, detail and form for X", "a polished responsive flow for X", or to review such a flow.
argument-hint: "[EntityName] [project path]"
---

# Entity flow views: list -> detail -> sheet or form

Declare the three screens of `$ARGUMENTS`. Everything is a **declaration on an existing builder**. If a result is not
polished enough, report a framework gap; do not write CSS, do not add a component, do not build a layout by hand.

API detail lives in the framework repo, not here: `docs/ui-patterns/{list,detail,form}.md` and `AGENTS.md`. Read them
first. Working examples: `demo/.../ui/views/Driver*View.java` (sheet form), `Vehicle*View.java` (page form).
Where this skill or those docs and the Javadoc of the four configurators disagree, the Javadoc (the code) wins.
**Shape of the three classes: copy `references/skeleton.md`**, then fill the placeholders. Views override `define()`
(form: `defineShared()`) and keep the service as a field; there is no static `definition(service)`.

## Hard limits (stop and ask rather than cross)

- No new CSS, no `native-look.css` edit, no `getStyle()`, no colour literal. Colour is `Highlight.AccentColor` through
  **one** `Map<String, AccentColor>` per entity, reused for pill, badge and master row.
- No new component and no raw layout (`VerticalLayout`, `Div` trees). Screens come from `Components.entityList`,
  `Components.entityDetail` and `EntityFormDefinition.of`. A custom block goes through `.layout(...)` /
  `.detailLayout(...)` and must render on every size (never hidden on phone).
- Data is lazy: `rows`, `count`, `positionOf` over a service. Never load all rows.
- Create and edit permission is enforced in the **service** (`AccessPolicy.current().require(...)`); the UI only mirrors it.
- One phone tree: no phone-only view, no `if (phone)` in a view.

## Confirm before writing (ask if unclear; never guess fields)

1. The entity bean and its fields, the **title** property, the **status** field and its values (drives the tone map).
2. Permission resource (default: lowercase plural) and the menu group / breadcrumb module.
3. Field count of the form. **Fewer than 10 inputs open in a sheet, 10 or more as a page**; override only with
   `.editFormMode(...)` or the `create(label, definition, mode)` overload.

## The flow, one configurator per step

| Step | Screen | Configurator | Declares |
|---|---|---|---|
| 1 | `<E>ListView` | `EntityListConfigurator` | data, header, chips, desktop + phone presentation, bulk action, create |
| 2 | `<E>DetailView` | `EntityDetailConfigurator` | lookup, master row, header, hero, panels, tabs, edit |
| 3 | `<E>FormView` | `EntityFormConfigurator` via `EntityFormDefinition` | steps, choices, save; hosted in a sheet or on a page |
| 3 | sheet host | `SheetConfigurator` | **not written by you** for the form (the framework hosts it). Use `Sheet` only for non-form content, see below |

All three live in one package; the list owns `STATUS_TONES` and the detail and form reuse it.

### 1. List (`EntityListConfigurator`)

Always declare: `rows`, `count`, `positionOf`, `route`, `detail`, `title`, `header` (breadcrumb + `headline` + status
count `subtitle`), `chips` (All + one per status or category), `on(DesktopListPresentation)` with `stats` and
`columns`, `searchPrompt`, `on(PhoneListPresentation)` with `mediaRows(..., THUMBNAIL)` and `sortOption`,
`resultLabel`, `layout(l -> l.title().search().filters().caption().rows())`, `idOf`, `statusTones`, at least one
`bulkAction(...).requires(<resource>:UPDATE)`, and `create(label, <Form>.defineShared())`.

**KPI cards (desktop).** Two parts, both required, or no card shows: `.stats(() -> ...)` inside
`DesktopListPresentation`, **and** `.stats()` in the layout: `.layout(l -> l.title().stats().search().filters().caption().rows())`.
A layout shows only the parts it names, so a layout without `stats()` silently drops the cards (this was missed in the
first Driver draft, and in Vehicle and RFQ). Style: the Highlight demo's **"KPI Stat Cards"** (`/highlight`, value-first +
accent + badge), inside `Responsive.statRow(...)`: `valueFontSize(Font.Size.XXLARGE).valueFirst()`,
`accentColor(...)`, `details(share of total)`, `suffix(IconBadge.builder(icon.create(), Alert.Variant.X).build())`,
`ariaLabel(...)`. Four tiles: total, then one per status. Chosen over the other examples because it is the only one that
carries value, trend/share and a status icon in one compact card; project cards need a progress value, financial cards a
previous-period figure. Phones get the one-line `subtitle` instead (stats are desktop only).

### 2. Detail (`EntityDetailConfigurator`)

Always declare: `entityLookup`, `initialEntity`, `masterHeading`, `masterRowContent`, `breadcrumbPrefix`,
`header`, `heroStrip`, **two** `panel`s on Overview, `overviewTabLabel`, **one `tab` per further category of the
entity's information, then a last Activity tab** (see "One view holds everything" below), and `editFormDefinition(<Form>.defineShared())`.
**Method names are the ones in `EntityDetailConfigurator` (`panel`, `tab`, `header`, `detailLayout`).** The framework's
`docs/ui-patterns` and `AGENTS.md` (2026-12-18) describe renamed ones (`detailPanel`, `detailTab`, `entityHeader`) that
do not exist in the code yet; before writing, grep the interface for the name you are about to use.
The **Activity** tab is a `TimelineStepper` (`/timeline-stepper`), not a key-value list:
`TimelineStepper.builder().items(entries).hasMore(false).width("100%").build()` with `AuditEntry(id, time, actor, title)`
`.detail(...)` `.severity(...)`. Use real audit rows when the project has an audit table, newest first. If it has none,
build entries only from dated facts of the entity (hired, licence expiry, current status) and say so in the report; never
invent history. Map status tones to `Severity` (ERROR, WARNING, SUCCESS, INFO).
Extra actions: `entityAction(ActionType.DECISION | MENU | DESTRUCTIVE_MENU, ...)`, at most two decisions.

### 3. Form (`EntityFormConfigurator`)

`entityLabel`, `returnToList`, `initialValues`, one `formStep` per group (a property with a fixed value set is
`choices`, never free text), `resource`, `load`, `pages(FormView, FormView)` (one class serves create and edit), `save`
(return `null` for success, a message to reject). Keep every field the user listed.

### Sheet (`SheetConfigurator`), only for non-form content

For a filter drawer, a confirmation or a read-only preview opened from the list or detail: `Sheet.builder()` with
`side(BOTTOM)` on phones, `title`, `description`, `lazyContent` (built on first open), `fullscreenOnMobile(true)`,
`historyEnabled(true)` (default; back closes it), `closeButton(true)`, a `footer`. Leave `docked`, `resizable` and
`mode(STANDARD)` for desktop side sheets. Never put a second form in a sheet when the entity form already opens as one.

## Decision rules (so two runs give the same screens)

Where the skill leaves a choice, apply these in order; ask the user only if a rule cannot be applied.

- **Title** is the entity's display name property (`name`, or `title()` if the bean has it); **sub** is its identifier-like
  field (licence number, plate, number).
- **Desktop columns** (4): title, identifier-like sub, the key *category* field (e.g. licence class, fuel type), status.
  The dates are not columns.
- **Phone metrics** (2): first the key category field, second the most time-relevant date (`formatDateShort`).
  Sort options: title, then the identifier-like sub.
- **Bulk action**: one, moving the neutral status to the first non-neutral one that is not an error (Active -> On leave,
  icon PAUSE, label "Put on leave"), shown only where the row is in the neutral status.
- **KPI tiles**: total first ("<E>s", detail "registered", PURPLE, USERS, `Alert.Variant.INFO`), then one per status,
  label = the status text, detail `"<n>% of <e>"`, colour/icon/badge: neutral GREEN / CHECK_CIRCLE / SUCCESS,
  info-tone INFO / CLOCK / INFO, error-tone **WARNING** / BAN / WARNING (the card is one step quieter than the pill by
  design; the pill keeps ERROR). Helpers: `share(part,total)` and `tile(label, value, detail, accent, icon, variant)`,
  `value` formatted with `UIUtils.formatUnits`, `ariaLabel(label + " <e>")`.
- **Detail header subtitle**: `<sub> · class <category>` (lowercase noun, as the label of the category).
- **Hero cells** (4, in this order): status, category, the most time-relevant date, the second date. Labels short
  ("Status", "Class", "Expires", "Hired"); dates with `UIUtils.formatDate`.
- **One view holds everything about the item.** Every bean field is shown somewhere in the detail, grouped by
  category. Overview = hero + two panels: "<E>" (identity: name, status) and "Contact" (phone, email). Then one `tab`
  per further category, each a `Components.keyValueList().asFields()` of that category's fields. Driver: **Licence**
  (number, class, expires), **Employment** (hired, notes). Another entity: one tab per subject (Vehicle:
  Specification, Usage, Purchase), 2-5 fields each; a related entity (child rows) is its own tab with a lazy table.
  **Activity** is always last. A field appears in exactly one panel or tab (hero and header may repeat it). Tab labels
  are single nouns; helpers `licence(d)`, `employment(d)`, `activity(d)` are `private static`, named after the tab.
- **Form steps** (2): step 1 = title, contact (phone, email) and the status `choices`; step 2 = sub, dates, notes and the
  category `choices`. Purposes: "Who they are" / "What they may drive" style, one short line each.
  `choices` values = the values the seed data and the entity's constants use, nothing invented.
- **Activity timeline order**: collect the dated entries, sort by their date string descending (ISO dates sort as text)
  *before* building the stepper; `AuditEntry` has no timestamp accessor, so keep the date next to the entry
  (`record Dated(String date, AuditEntry entry)`) or sort the source dates first. A past-expiry or
  within-90-days date turns the entry to ERROR / WARNING; the status entry's severity is
  ERROR for the error-tone status, WARNING for the info-tone (on-leave-like) status, SUCCESS for the neutral one;
  its detail is the entity's notes.
- **Wording** (pin it, it is where runs still differed): panels are named after the subject ("Driver", then "Contact");
  panel labels repeat the noun ("Licence number", "Licence class", "Licence expires"); form steps are titled by purpose
  ("Who they are", "What they may drive") with a short sub-line listing what is in them; timeline actor is "System" and
  the entries are "<Thing> expires" / "Status: <status>" / "Hired"; `fields(...)` is written before `.choices(...)`;
  `initialValues` only for a date the spec says defaults to today; `choices` for a value set use exactly the seed values
  (Driver: B, C, C1); status goes in the phone row and the hero as plain text.
- **Timeline details**: the status entry is dated today (so it sorts first unless the expiry is in the future), actor
  "System", title "Status: <status>", detail = notes (none when blank). Expiry entry: actor "Licence", title
  "Licence expires" / "Licence expired", detail "Class <x>"; severity ERROR if past, WARNING if `before(today.plusDays(90))`,
  else INFO. Hired entry: actor "HR", title "Hired", SUCCESS, no detail.
- **Form step sub-lines**: step 1 "Name, contact and status", step 2 "Licence, dates and notes". Use `plusDays(90)`
  for the expiry warning. Chips follow the order of the entity's status constants.
- **Header subtitle** literally: `<identifier> · class <category value>`. **No `initialValues`** unless the entity
  declares a default; Driver has none. Status is in the form step as `.choices(...)` only, not also in `.fields(...)`.
- **Null tone is safe**: `Components.statusBadge(label, STATUS_TONES.get(status))` with no entry renders a neutral pill.
  The tab/panel label wording repeats the noun only for Licence ("Licence number"); Employment uses "Hired", "Notes".
- **Imports**: `GroupedCounts` is in the project's `data.service` package; `MediaRow`, `MediaMetric`, `MediaPresentation`
  are nested in `EntityListBuilder`; `HeroStrip`, `KeyValueList` are in `components`. `UIUtils.formatUnits` takes an
  `int` (cast counts); `icon.create()` needs a `VaadinIcon`. `Alert`, `IconBadge`, `TimelineStepper(.AuditEntry,.Severity)` are in
  `com.iyensoft.vaadin.flow.components`; `Font` is `com.iyensoft.vaadin.flow.utils.Font`; `Highlight.AccentColor` as
  Vehicle imports it. Copy the rest from `Vehicle*View.java`.

## Polish rules (from the better-ui / ui-skills guidance, expressed as declarations)

| Rule | How to meet it without CSS |
|---|---|
| One tone per status | `STATUS_TONES` map; badge via the same map (`Variant` is derived, ERROR -> DANGER). A status with no entry is neutral on purpose. |
| Placeholders fit 320 px | `searchPrompt("Search drivers")`: at most about 15 characters; the long form clips at 320. |
| Numbers align | Format with `UIUtils` (`formatMoney`, `formatDateShort`, `formatUnits`, `initials`); never concatenate numbers by hand. |
| One date format per screen | Use `UIUtils.formatDate` everywhere on the detail (hero, panels, timeline); `formatDateShort` only in phone list metrics. |
| First row above the fold | The phone shows the one-line `subtitle` summary, not the KPI cards (`stats` is desktop only). |
| Short, scannable metrics | At most two `MediaMetric`s per row, plain values ("30 May"), the label is shown by the framework. |
| Create button never covers a row | Use `create(...)`: the framework provides the FAB and scroll clearance. |
| Forms keep desktop fields (Option B) | Use `fields`, `choices`, `toggle`; no phone-specific restyling. |
| Touch targets 44 px | Framework-owned; measure, and list any miss as a gap. |
| Captions | Give every bean property a `@Caption`; desktop headers and form labels read it. |

## Verify (all required, both widths)

1. Apply through the dev loop (`bash demo/.vaadin/vaadin-dev apply`, never `mvn spring-boot:run`); wait for `Stable`.
2. Run the `mobile-ui-review` skill on list, a detail (`/<plural>-detail?id=`), the New sheet and the Edit sheet at
   **390x844 and 320x640**, reaching each by clicking, and scroll the list to the bottom.
3. Add or extend the Playwright screenshot spec (iOS and Android at 320 and 390, plus desktop) as `AGENTS.md` requires.
4. Check a denied user sees neither New nor Edit (`AccessPolicy.use(...)`, reset in `@AfterEach`).
5. If any screen would not be approved by a designer, stop and report screen, viewport and reason in a table. Do not
   patch around a framework fault: record it under **Framework gaps**.

## Framework gaps (report, do not work around)

None open from the Driver run. The six found were fixed at the source, so the skill can rely on them:

| Was | Now |
|---|---|
| "Open filters" button 40 px wide | `grid-toolbar.css`: `min-width/min-height: 2.75rem` on `.grid-toolbar__filter` |
| Chips had `touch-action: auto` | `chip.css`: `.chip-btn { touch-action: manipulation }` |
| Detail badge could not take a tone | `Components.statusBadge(label, AccentColor)` and `StatusBadge.Variant.of(AccentColor)`: use the list's `STATUS_TONES` directly |
| Mixed short and long dates on one screen | Sample rule: one format per screen; use `UIUtils.formatDate` for expiry and hire dates |
| Raw property names as table headers | Rule: every bean property gets `@Caption` |
| "12:00 AM" on date-only timeline entries | `timeline-stepper.js`: an ISO date-only timestamp renders as a date; pass `localDate.toString()` |

When a new gap appears, record it here as a one-line item with the screen and viewport; fix it in the framework
(shared CSS or builder option), never in the view.

## Don't

- Don't copy `CrmUi.java` / `QuotationsUi.java` (unreferenced leftovers), and don't create per-entity `FooUi` helpers.
- Don't hand-write a sheet host for the entity form, and don't use `create(label, ViewClass)` (no permission check).
- Don't edit `entity-views`; this skill is independent of it.

## Constraints

Allowed: `Components.entityList` / `entityDetail`, `EntityFormDefinition.of`, `EntityListView` / `EntityDetailView` /
`EntityFormView` with `define()` / `defineShared()`, the configurator methods named in the framework Javadoc,
`UIUtils`, `Highlight.AccentColor`, Holon `BeanDatastoreHelper` services, `AccessPolicy` in the service.

Banned: new CSS or `native-look.css` edits for a view, `getStyle()`, colour literals, raw layouts (`VerticalLayout`,
`Div` trees), phone-only views or `if (phone)`, loading all rows, `@Autowired`, `PropertyBox` as the domain model,
per-entity `FooUi` helpers, and permission checks only in the UI. Raw Vaadin only with
`// FALLBACK: no Holon equivalent for <thing>`.
