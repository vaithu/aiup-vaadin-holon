---
name: implement-master-detail
description: >
  Implements a full master-detail CRM-style view using Holon Platform + Vaadin Flow,
  following the Acme CRM HTML mockup patterns (desktop list, desktop detail, desktop
  new-form, mobile list, mobile detail, mobile new-form). Use when the user asks to
  "implement a list/detail view", "build the customer screen", "create a master-detail
  layout", "implement a new-entity form with live preview", or references any of the
  Acme CRM mockup screens. Consult html-to-holon-component-map.md as the primary
  guide for translating every mockup region into the correct Holon component.
---

# Implement Master-Detail View

> **Screen builders first.** A master-detail screen is an `EntityListView` + `EntityDetailView` + `EntityFormView`
> declared by overriding `define()` / `defineShared()`: the detail is
> `Components.entityDetail(new <E>ListView(service).define())`, which reuses the list as its master pane (see
> `../holon-vaadin-flow-ui/references/screen-builders.md` and the master
> `../holon-vaadin-flow-ui/references/html-to-holon-component-map.md`). `MasterDetailLayout` / `MasterDetailBuilder`
> are only for a hierarchy (`Components.masterDetail(Type.class)`) or what the builders do not cover; if even that
> cannot express the need, stop and ask the developer (`rules/holon-stack.md`, "UI source").

## Prerequisites

Before writing any code, verify that all three artifacts exist:

| Required artifact | Created by |
|---|---|
| `docs/use_cases/UC-XXX-*.md` (the use case being implemented) | `/use-case-spec` |
| `docs/entity_model.md` | `/entity-model` |
| at least one Flyway script in `src/main/resources/db/tenant-migration/` (holon-saas) or `src/main/resources/db/migration/` (single schema) | `/holon-flyway-schema` |

If any file is missing, **stop** and tell the user which skill to run first:
> "`docs/use_cases/UC-XXX-*.md` not found — run `/use-case-spec UC-XXX` first."  
> "`docs/entity_model.md` not found — run `/entity-model` first."  
> "No Flyway migration scripts found — run `/flyway-schema` first."

Do not attempt to infer or recreate the missing artifact.

> **Screen map first.** If the project has `docs/architecture/screens.md`, find the screen this work belongs on and add to it; never create a view, route or menu item the map does not name, and stop and ask when the map does not cover it. See `../holon-vaadin-flow-ui/SKILL.md`, "Screens, not views".

## Instructions

Implement the use case `$ARGUMENTS` as a master-detail CRM view using the Holon Platform
+ Vaadin Flow stack, faithfully reproducing the layout and component patterns from the
Acme CRM HTML mockups.

Read the Constraints section and the Pre-Emit Checklist before writing any code.
**Always read [`html-to-holon-component-map.md`](../holon-vaadin-flow-ui/references/html-to-holon-component-map.md)
first** — it is the authoritative guide for which Holon component maps to each mockup
region.

Do **not** create test classes — `/use-case-test` runs the dedicated test layers
(`holon-persistence-test`, `holon-vaadin-flow-ui-test`, `holon-vaadin-e2e-test`) for that.

## Constraints

**Read `../../rules/holon-stack.md` (in plugin `aiup-holon`: glob `**/rules/holon-stack.md`) before generating.**

### Allowed

- `com.holon-platform.*` — all Holon modules
- Screens: `Components.entityList(T.class)`, `Components.entityDetail(...)`, `Components.entityForm(T.class, T::new)` in `EntityListView` / `EntityDetailView` / `EntityFormView` (`com.iyensoft.vaadin.flow.internal.components.entity`)
- Data grids inside a screen part use `Components.listing(T.class)` (→ `ListingBundleBuilder<T>`); `ListingBundle<T>` is in `com.iyensoft.vaadin.flow.components` (module `iyen-core`)
- Entity forms inside a screen part use `EntityFormPanel.bean(T.class)` from `com.iyensoft.vaadin.flow.components.EntityFormPanel` — **not** `EntityPanelForm`, not `EntityFormPanel.builder()`
- Multi-step create forms are `formStep(...)` on the `EntityFormView` definition; `Components.entityCreationForm()` / `formStepCard()` only outside an `EntityFormView`
- Hierarchy master-detail only: `Components.masterDetail(T.class)` (→ `MasterDetailBuilder`, `MasterDetailLayout<T>`; `MasterDetailConfigurator` has `viewMode`, `withMobileSheet`, `withUrlSync`)
- `MasterDetailLayout`, `MasterDetailAccent`, `Panel`, `DetailSyncAware` and **all** master-detail builders (`MasterDetailBuilder`, `MasterDetailConfigurator`, `LazyTabsBuilder`, `AppShellLayoutBuilder`, etc.) are in `com.iyensoft.vaadin.flow.components(.builders)` — **not** `vaadinplus`.
- Presentational components (`HeroStrip`, `ArAgingBar`, `EntityFormPanel`, `EntityCreationForm`, `FormStepCard`, `TimelineStepper`, `StickyActionBar`, `LivePreviewCard`, `ChecklistPanel`, `StatusBadge`, `Tag`, `Chip`, `ChipGroup`, `Sheet`, `SheetStack`, `AppShellLayout`, `AppBar`, `Header`, `Footer`, `Alert`, `Breadcrumb`, `Pagination`, `Carousel`, `IconBadge`, `InputGroup`, `InputOTP`, `LineItemGrid`, `TotalsCard`, `TransferList`, `Highlight`, `Empty`, `GridHeader`, `WizardFrame`, `DynamicFilterPanel`, `BulkItemPickerDialog`, `CollaborationFormSupport`, etc.) are in `com.iyensoft.vaadin.flow.components`. `KeyValueItem`, `KeyValueList`, `KeyValuePair(s)`, `BeanToMap`, `Layout`, `ResponsiveDiv` are one level up in `com.holonplatform.vaadin.flow.vaadinplus`.
- Hero card uses `Components.heroStrip()` (Javadoc-confirmed facade) → `HeroStrip` (`com.iyensoft.vaadin.flow.components`)
- AR aging visualisation uses `ArAgingBarBuilder.create()` → `ArAgingBar` (`com.iyensoft.vaadin.flow.components`)
- Buttons use `ButtonBuilder.create()` with `.primary()` / `.error()` / `.secondary()` / `.tertiary()` — never raw `ButtonVariant.LUMO_*`
- Notifications use `Components.notification()` — never raw Vaadin `Notification`
- `com.vaadin.flow.signals.*` — permitted only for reactive state propagation (see `holon-stack.md`)
- `org.springframework.boot:spring-boot-starter` + Holon Spring Boot starters (bootstrap only)
- `org.springframework.stereotype.{Service,Component,Repository}` — only when Spring lifecycle is required

### Banned — refuse to emit

- `com.holonplatform.core.property.PropertyBox` — use `Bean` + `BeanPropertySet` exclusively
- `jakarta.persistence.*` / `javax.persistence.*` — unless Holon JPA Datastore is explicitly required and justified; when justified, run the JPA anti-pattern guardrail (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`) and emit zero 🛑 findings
- `org.springframework.data.jpa.*`, `org.springframework.data.repository.*`
- `org.springframework.web.bind.annotation.*` — no Spring MVC
- `org.springframework.beans.factory.annotation.Autowired` — use constructor injection
- `com.vaadin.flow.component.*` / `com.vaadin:vaadin-core` — raw Vaadin core; stop and ask the developer if no Holon equivalent exists

## Pre-Emit Checklist

- [ ] No `PropertyBox` in emitted code
- [ ] **JPA anti-pattern guardrail** — any emitted JPA code or `spring.jpa.*` property scanned against `../../rules/jpa-anti-patterns.md` (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`): zero 🛑 findings, every ⚠️ waived inline with `// JPA-WAIVER(<id>):`, guardrail report included in the final report
- [ ] Classes in the role sub-packages of `com.example.<app>.<feature>`: `.bean`, `.model`, `.service`, `.views` — no top-level layer packages
- [ ] Services use `BeanDatastoreHelper<T>`; `findSlice(offset, length, …)` used in every fetch callback — `findAll()` never called inside a fetch lambda
- [ ] `<Entity>Model` interface with `public static final BeanPropertySet` and typed `PathProperty` constants
- [ ] **List view**: `EntityListView` overriding `define()` with `.rows/.count/.positionOf`, `.chips(...)`, `.statusTones(...)`, `.create(...)`
- [ ] **Detail view**: `EntityDetailView` overriding `define()` with `heroStrip`, `panel`s and `tab`s, **nothing bare in a tab** (a `KeyValueList`, `ListingBundle` or `TimelineStepper` each in a `panel`; panel actions in the panel header via `(item, p) -> p.actions(...)`); `ArAgingBar` for AR aging, `TimelineStepper` for activity, `ListingBundle` for sub-entity tables, `KeyValueList` (not read-only `EntityFormPanel`) for key/value sections; Activity tab last
- [ ] **New-entity form**: `EntityFormView` overriding `defineShared()` with `formStep(...)`, `saveEntity`, `returnToList`; no hand-assembled `EntityCreationForm` / `StickyActionBar` inside it
- [ ] **Mobile**: one declaration, the builders switch presentation (`PhoneListPresentation` / `PhoneDetailPresentation`); no separate mobile view class and no `MasterDetailLayout` mobile wiring for a normal list/detail
- [ ] All categorical fields (`statusId`, `tierId`, `regionId`, `industryId`, `countryId`, …) are `Long` FKs bound via `Input.singleSelect(Long.class).allowCustomValue(true).withCustomValueSetListener(…)`
- [ ] `StatusBadge` used for status columns; `Tag` used for tier/category badges — no raw string rendering
- [ ] Every `ListingBundle` calls `.emptyState()` and `.noResultsState()`
- [ ] No `@Autowired` — constructor injection only
- [ ] All user-visible strings use `Localizable.of(fallback, key)`; every bean field has `@Caption(value, messageCode)`
- [ ] Every input has `.label(Localizable.of(…))`; icon-only buttons have `.ariaLabel(Localizable.of(…))`
- [ ] Auth guard: `@Authenticate` + `@RolesAllowed` on every `@Route`; `AuthContext.require().isPermitted(…)` in `beforeEnter` for action-level checks
- [ ] Action buttons use `.primary()` / `.secondary()` / `.tertiary()` / `.error()` — never raw `ButtonVariant`
- [ ] Notifications via `Components.notification().success()/error().open()`
- [ ] **AppBar defaults**: the shell has a working global search field, a notifications bell, a user avatar with a working Sign out action, and a language switcher (English + at least one additional locale) with two message bundles (`messages.properties` + `messages_<lang>.properties`) — see [`../holon-vaadin-flow-ui/references/app-shell-defaults.md`](../holon-vaadin-flow-ui/references/app-shell-defaults.md); `.languages(...)`/`.user(...).menu(...)` render but do not wire clicks, so build working equivalents via `customizeEnd(...)`
- [ ] **UI source**: no CSS written, no new component class, no colour, font or spacing hard-coded in Java; a gap in the library is raised and recorded, not closed in the project - see `rules/holon-stack.md`, "UI source"
- [ ] All `Instant` fields map to `TIMESTAMPTZ`; timezone captured in `MainLayout.onAttach` via `ExtendedClientDetails`; displayed timestamps formatted via `DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM).withZone(sessionZone())`
- [ ] Full compilation verified (`./mvnw compile` or `./gradlew compileJava`)
- [ ] **File-set complete**: every file listed in "Emitted File Set (deterministic)" has been created — no file omitted
- [ ] **No separate mobile view classes**: confirm zero `*Mobile*` or `*mobile*` class names exist in the emitted set; mobile behaviour is handled by responsive Holon components on the single desktop view class
- [ ] **Demo data seeded** (`demo` Spring profile, `src/main/resources/db/demo-seed/V9NN__demo_seed_<entity>.sql`, 5–10 rows per entity mirroring the mockup's own sample names/numbers, plus at least one row per lookup table) — see [`../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md`](../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md)
- [ ] **Mandatory visual verification performed**: app run with the `demo` profile, `<Entity>ListView` and `<Entity>DetailView` screenshotted with data loaded, compared region-by-region against the mockup and against the Emitted File Set's implied layout — no `Full`-fidelity region (master list, hero strip, tabs, forms) rendered empty/zeroed; screenshots + comparison notes attached to the final report

## Emitted File Set (deterministic)

Every run of this skill for a customer-like feature **must** produce exactly the following files,
placed by role in `com.example.<app>.<feature>.bean` (beans, lookup beans), `.model` (`*Model`), `.service` (`*Service`) and `.views` (views, dialogs). The class names below are
derived from the reference implementation in `demo/crm-minimal/src/main/java/com/example/crm/customer/`.

### Domain + model

| File | Purpose |
|---|---|
| `<Entity>.java` | Plain JavaBean with `@DataPath` / `@Identifier` / `@Caption`; Jakarta Bean Validation constraints |
| `<Entity>Model.java` | `public static final BeanPropertySet<Entity> BEAN = BeanPropertySet.create(Entity.class)` + typed `PathProperty` constants |
| `<Entity>Status.java` | Enum (or `@DataPath` bean) for the status lookup |
| `<Entity>StatusLookupModel.java` | `BeanPropertySet` + `PathProperty` constants for status lookup rows |
| `<Entity>Tier.java` | Enum (or `@DataPath` bean) for the tier lookup |
| `<Entity>TierLookupModel.java` | `BeanPropertySet` + `PathProperty` constants for tier lookup rows |

### Service layer

| File | Purpose |
|---|---|
| `<Entity>Service.java` | `BeanDatastoreHelper<Entity>`-backed; exposes `findSlice`, `findById`, `save`, `delete` |
| `<Entity>StatusLookupService.java` | `BeanDatastoreHelper<EntityStatus>`-backed; exposes `findSlice` for status lookup |
| `<Entity>TierLookupService.java` | `BeanDatastoreHelper<EntityTier>`-backed; exposes `findSlice` for tier lookup |

### View layer (one class per concern — desktop + mobile in the same class)

| File | Mockup(s) mirrored | Key components |
|---|---|---|
| `<Entity>ListView.java` | `customer-list.html` + `customer-list.mobile.html` | `EntityListView`, `.chips`, `.statusTones`, `StatusBadge` |
| `<Entity>DetailView.java` | `customer-detail.html` + `customer-detail.mobile.html` | `EntityDetailView`, `HeroStrip`, `panel`, `tab`, `KeyValueList`, `ArAgingBar`, `TimelineStepper` |
| `<Entity>FormView.java` | `customer-new.html` + `customer-new.mobile.html` | `EntityFormView`, `formStep`, `saveEntity` |

### Shared shell (create once per app, reuse across features)

| File | Purpose |
|---|---|
| `shared/<App>AppLayout.java` | `AppShellLayout` with side rail, global search, notifications, user chip |
| `shared/DashboardView.java` | Default landing view wired to `<App>AppLayout` |
| `shared/NotFoundView.java` | 404 error view |
| `shared/InternalErrorView.java` | 500 error view |
| `shared/AccessDeniedView.java` | 403 error view |

### Resources

| File | Purpose |
|---|---|
| (no stylesheet) | No CSS is written; styling comes from the library - see `rules/holon-stack.md`, "UI source" |
| `src/main/resources/messages.properties` | All `Localizable` message keys |
| `src/main/resources/db/tenant-migration/V*.sql` (or `db/migration/`) | Flyway DDL for the entity + lookup tables (created by `/holon-flyway-schema`) |

> **Rule**: mobile screens share the **same** Java class as the desktop screen. Never emit a
> `<Entity>MobileListView`, `<Entity>MobileDetailView`, `New<Entity>MobileView`, or any other
> `*Mobile*`-named class. Mobile behaviour comes from the screen builders' phone presentations
> (`PhoneListPresentation`, `PhoneDetailPresentation`) and responsive Holon components (`HeroStrip`, `Sheet`).

## Workflow

1. Read the use case specification from `docs/use_cases/UC-XXX-*.md`
2. Read the entity model from `docs/entity_model.md`
3. **Read [`html-to-holon-component-map.md`](../holon-vaadin-flow-ui/references/html-to-holon-component-map.md)** — identify the Holon component for every UI region in the mockup before writing a single line of code
4. Read [`../../../aiup-holon/skills/holon-persistence/references/bean-model.md`](../../../aiup-holon/skills/holon-persistence/references/bean-model.md) — JavaBean conventions
5. Read [`../../../aiup-holon/skills/holon-persistence/references/datastore-patterns.md`](../../../aiup-holon/skills/holon-persistence/references/datastore-patterns.md) — Datastore query/save/delete
6. Read [`../holon-vaadin-flow-ui/references/holon-vaadin-ui.md`](../holon-vaadin-flow-ui/references/holon-vaadin-ui.md) — UI component patterns
7. Read [`../holon-vaadin-flow-ui/references/component-dictionary.md`](../holon-vaadin-flow-ui/references/component-dictionary.md) — Holon component dictionary with correct class names, package paths, real API snippets, I18N and A11Y rules
8. Read [`../holon-vaadin-flow-ui/references/configurator-api.md`](../holon-vaadin-flow-ui/references/configurator-api.md) — fluent builder/configurator mix-ins
9. Read [`../holon-vaadin-flow-ui/references/security-patterns.md`](../holon-vaadin-flow-ui/references/security-patterns.md) — Holon Auth patterns
10. Read [`../holon-vaadin-flow-ui/references/context-wiring.md`](../holon-vaadin-flow-ui/references/context-wiring.md) — Holon Context wiring
11. Read [`../holon-vaadin-flow-ui/references/navigation.md`](../holon-vaadin-flow-ui/references/navigation.md) — `Navigator.get()`, `@QueryParameter`, `@OnShow`, URL sync
12. Read [`../holon-vaadin-flow-ui/references/error-handling.md`](../holon-vaadin-flow-ui/references/error-handling.md) — validation errors, optimistic-lock, global error views
13. Read [`../../../aiup-holon/skills/holon-persistence/references/audit-wiring.md`](../../../aiup-holon/skills/holon-persistence/references/audit-wiring.md) — §"Which mode" first: extend the audit base class where Spring Data auditing is wired, else `AuditUtil`
14. Read [`../holon-vaadin-flow-ui/references/app-configuration.md`](../holon-vaadin-flow-ui/references/app-configuration.md) — `application.yml`, BOM imports, JVM flags
15. Read [`../holon-vaadin-flow-ui/references/architecture.md`](../holon-vaadin-flow-ui/references/architecture.md) — package-by-feature layout, co-location rules
16. Check existing code for patterns and conventions
17. **Feature package**: classes go in `com.example.<app>.<feature>.bean` / `.model` / `.service` / `.views` by role
18. **Domain + Model**: JavaBean(s) with `@DataPath` / `@Identifier`, `@Caption(value, messageCode)` on every user-visible field, Jakarta Bean Validation constraints on the bean
19. **Service**: `BeanDatastoreHelper<T>`-backed service; stamp audit fields with `AuditUtil.stampCreate` / `stampUpdate` only in manual mode — never where Spring Data auditing is wired
20. **List view**: `EntityListView.define()` — `.rows/.count/.positionOf` bound to the service, `.chips(...)` filters, `.statusTones(...)`, `.create(...)`; the detail opens by route on desktop and as a sheet/page on the phone
21. **Detail view**: `EntityDetailView.define()` — `heroStrip` at top, overview `panel`s, then one `tab` per category, **every tab body in panels** (`KeyValueList` for fields, `ArAgingBar` for aging, `ListingBundle` for sub-tables, `TimelineStepper` for activity, each inside a `panel` with its actions in the panel header)
22. **New-entity form**: `EntityFormView.defineShared()` — one `formStep(title, subtitle, ...)` per logical section, `saveEntity`, `returnToList`
23. **Error views**: ensure `NotFoundView`, `InternalErrorView`, `AccessDeniedView` exist in `shared`
24. **Theme**: `@StyleSheet(Lumo.STYLESHEET)` on `AppShellConfigurator`; no other stylesheet and no CSS written (`rules/holon-stack.md`, "UI source")
25. **Timezone**: `MainLayout.onAttach` → `ExtendedClientDetails` → `ZoneId` stored in `VaadinSession`; `sessionZone()` helper used wherever timestamps are displayed
26. Run the Pre-Emit Checklist — fix every violation before proceeding
27. Verify full compilation
28. **Seed demo data**: `demo` Spring profile + `src/main/resources/db/demo-seed/V9NN__*.sql` reusing the mockup's own sample entity names/numbers so the master list and detail hero are never empty during verification — see [`../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md`](../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md)
29. **Mandatory visual verification (blocking)**: run the app with the `demo` profile, screenshot `<Entity>ListView` and `<Entity>MasterDetailView` with data loaded, and compare region-by-region against the mockup using the html-to-holon-component-map's mapping table. A `Full`-fidelity region (master list rows, hero strip values, KPI numbers, tabs, forms) rendering empty is a regression — fix the seed data or the Datastore query and re-verify before reporting completion. `Manual`/out-of-scope regions (entities outside the current model, decorative gradients/animations) are **not** part of the completion bar — report them explicitly instead of chasing pixel-for-pixel equality

## Resources

- [`html-to-holon-component-map.md`](../holon-vaadin-flow-ui/references/html-to-holon-component-map.md) — **start here**: maps every Acme CRM mockup region (shell, list, detail, new-form — desktop + mobile) to the exact Holon component and API call; includes 10 global rules enforced on every view
- [`../../../aiup-holon/skills/holon-persistence/references/bean-model.md`](../../../aiup-holon/skills/holon-persistence/references/bean-model.md) — `@DataPath`, `@Identifier`, `BeanPropertySet`
- [`../../../aiup-holon/skills/holon-persistence/references/datastore-patterns.md`](../../../aiup-holon/skills/holon-persistence/references/datastore-patterns.md) — query, save, delete idioms
- [`../holon-vaadin-flow-ui/references/holon-vaadin-ui.md`](../holon-vaadin-flow-ui/references/holon-vaadin-ui.md) — `Input.*`, `ListingBundle`, `EntityFormPanel`, responsive layout, button variants, theme CSS
- [`../holon-vaadin-flow-ui/references/component-dictionary.md`](../holon-vaadin-flow-ui/references/component-dictionary.md) — authoritative Holon component dictionary with correct class names, package paths, real API snippets, I18N conventions, A11Y rules
- [`../holon-vaadin-flow-ui/references/configurator-api.md`](../holon-vaadin-flow-ui/references/configurator-api.md) — fluent configurator mix-ins inherited by every Holon builder
- [`../holon-vaadin-flow-ui/references/security-patterns.md`](../holon-vaadin-flow-ui/references/security-patterns.md) — `Realm`, `AuthContext`, `@Authenticate`, `@RolesAllowed`
- [`../holon-vaadin-flow-ui/references/context-wiring.md`](../holon-vaadin-flow-ui/references/context-wiring.md) — `Context.get()`, Holon Spring Boot auto-config
- [`../holon-vaadin-flow-ui/references/navigation.md`](../holon-vaadin-flow-ui/references/navigation.md) — `Navigator.get()`, `@QueryParameter`, `@OnShow`, URL sync
- [`../holon-vaadin-flow-ui/references/error-handling.md`](../holon-vaadin-flow-ui/references/error-handling.md) — `ValidationException`, `DataAccessException`, optimistic-lock, global error views
- [`../../../aiup-holon/skills/holon-persistence/references/audit-wiring.md`](../../../aiup-holon/skills/holon-persistence/references/audit-wiring.md) — audit modes (base class vs `AuditUtil`/`AuditedBean`)
- [`../holon-vaadin-flow-ui/references/app-configuration.md`](../holon-vaadin-flow-ui/references/app-configuration.md) — `application.yml`, BOM imports, JVM timezone flag
- [`../holon-vaadin-flow-ui/references/architecture.md`](../holon-vaadin-flow-ui/references/architecture.md) — package-by-feature layout, co-location rules
- [`../holon-vaadin-flow-ui/references/app-shell-defaults.md`](../holon-vaadin-flow-ui/references/app-shell-defaults.md) — mandatory AppBar elements (search, notifications, user/sign-out menu, language switcher) and the two-locale i18n bundle + `LocalizationContext` wiring, ArchUnit enforcement
- [`../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md`](../holon-vaadin-flow-ui/references/demo-data-and-visual-verification.md) — mandatory demo data seeding + screenshot-based visual verification gate, and what "matching the mockup" does and doesn't mean
- [`../../rules/jpa-anti-patterns.md`](../../../aiup-holon/rules/jpa-anti-patterns.md) — JPA/Hibernate anti-pattern catalog + blocking guardrail protocol (run whenever JPA code is emitted)
- If configured, use the Vaadin MCP server (`https://mcp.vaadin.com/docs`) for Vaadin 25 component docs
- If configured, use the JavaDocs MCP server (`https://www.javadocs.dev/mcp`) for Holon Platform API
- See `../../rules/mcp-servers.md` (in plugin `aiup-holon`: glob `**/rules/mcp-servers.md`) to configure MCP servers
