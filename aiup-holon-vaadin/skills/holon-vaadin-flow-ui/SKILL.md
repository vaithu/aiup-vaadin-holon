---
name: holon-vaadin-flow-ui
description: >
  Implements the UI layer of a use case (UC-XXX) with Holon Platform + Vaadin Flow: Holon Vaadin Flow views with
  ListingBundle / EntityFormPanel, Holon Auth guards (@Authenticate, @RolesAllowed), navigation, I18N/A11Y, app
  shell, demo data and visual verification, calling the Holon `<Entity>Service` built by /holon-persistence. Use
  when the user asks to "build the UI for UC-001", "create a Vaadin view", "implement the Holon view", or
  mentions EntityFormPanel, ListingBundle, PropertyForm, PropertyListing, or Holon Auth. Normally run by
  /use-case-implement after /holon-persistence; it can also be run directly (it then builds missing domain classes
  by running /holon-persistence first).
---

# Holon Vaadin UI

## Layer contract

- **Consumes** the Handover of `/holon-persistence` (entities, Models, service methods). Without one, read the
  existing `*Service` classes; if none exist, run `/holon-persistence UC-XXX` first. Steps 17–18 of the Workflow
  below (domain, model, service) belong to that skill — skip them here when it already ran.
- **Produces** the `@Route` views, forms, dialogs, app shell, error views, demo seed and the menu entry.
- **Never touches** migrations, services or persistence code (report a missing method as a gap of
  `/holon-persistence`), tests, or `docs/` other than this skill's rows of the Markers table in
  `docs/architecture/stack.md` and new sections of `docs/open_questions.md`.
- **Run from `/use-case-implement`**: inherit its inputs, status check, gap answers and reconcile rules.

### Markers

| Layer | Skill | Kind | Marker to grep for |
|---|---|---|---|
| UI | holon-vaadin-flow-ui | Code | `UC-XXX` in the view's class Javadoc (`/** UC-XXX <Use Case Name>. */`) |
| UI | holon-vaadin-flow-ui | Code | `// UC-XXX BR-YYY:` directly above the guard or validator that enforces the rule |
| UI | holon-vaadin-flow-ui | Name | `@Route` view class `<Name>View` named after the use case |

### Handover

End the report with: views and routes created, roles guarding each, gaps recorded in `docs/open_questions.md`,
and visual-verification screenshots. Next: `/use-case-test UC-XXX` (→ `/holon-persistence-test`,
`/holon-vaadin-flow-ui-test`, `/holon-vaadin-e2e-test`).

# Implement Use Case

## Prerequisites

Before writing any code, verify that all three artifacts exist:

| Required artifact | Created by |
|---|---|
| `docs/use_cases/UC-XXX-*.md` (the use case being implemented) | `/use-case-spec` |
| `docs/entity_model.md` | `/entity-model` |
| at least one Flyway script in `src/main/resources/db/tenant-migration/` (holon-saas: schema per tenant) or, for a single-schema project, `src/main/resources/db/migration/` | `/holon-flyway-schema` |

If any file is missing, **stop** and tell the user which skill to run first:
> "`docs/use_cases/UC-XXX-*.md` not found — run `/use-case-spec UC-XXX` first." (if use case spec is missing)  
> "`docs/entity_model.md` not found — run `/entity-model` first." (if entity model is missing)  
> "No Flyway migration scripts found — run `/holon-flyway-schema` first." (if neither migration folder holds a script)

The project's `CLAUDE.md` and `docs/architecture/` may add rules (a screen map, a UI source rule). They
take precedence over this skill where they differ; read them before the references below.

Do not attempt to infer or recreate the missing artifact.

## Instructions

Implement the use case `$ARGUMENTS` using the Holon Platform + Vaadin Flow stack.

Read the Constraints section and the Pre-Emit Checklist before writing any code.
If the Vaadin or JavaDocs MCP servers are configured, consult them for Holon API signatures;
otherwise rely on the reference documents in this skill's `references/` folder.

Do **not** create test classes — use the dedicated `datastore-test`, `holon-vaadin-test`,
and `playwright-test` skills for that.

## Constraints

**Read `../../rules/holon-stack.md` (in plugin `aiup-holon`: glob `**/rules/holon-stack.md`) before generating.**

### Allowed

- `com.holon-platform.*` — all Holon modules
- **Screens are declared with the screen builders** of `iyen-core`: `Components.entityList(...)` in an `EntityListView`, `Components.entityDetail(...)` in an `EntityDetailView`, `Components.entityForm(...)` / `EntityFormDefinition` in an `EntityFormView` — see [`references/screen-builders.md`](references/screen-builders.md). Never assemble a list, detail or create/edit screen from raw components
- `Components.listing(T.class)` (→ `ListingBundleBuilder<T>`) and `EntityFormPanel.bean(T.class)` only as a **fallback** for what no screen builder fits (an embedded listing, a report, a form inside a tab), marked `// FALLBACK: no screen builder for <thing>`; bare `PropertyListing` / `PropertyForm` only with `// FALLBACK: ListingBundle/EntityFormPanel cannot express <thing>`
- Buttons use `ButtonBuilder.create()` from `com.holonplatform.vaadin.flow.components.builders.ButtonBuilder` with `.primary()` / `.error()` / `.secondary()` / `.tertiary()` — never raw `ButtonVariant`
- Notifications use `NotificationUtil` (`com.holonplatform.vaadin.flow.components.utils`) or `NotificationBuilder` (`com.holonplatform.vaadin.flow.components.builders`) — never raw Vaadin `Notification` with `NotificationVariant`
- `com.vaadin.*` — **BANNED**. If no Holon Vaadin Flow equivalent exists for a UI need, stop immediately and ask the developer what to use before generating any code.
- `org.springframework.boot:spring-boot-starter` + Holon Spring Boot starters (bootstrap only)
- `org.springframework.stereotype.{Service,Component,Repository}` — permitted when the class needs Spring lifecycle (`@Transactional`, `@EventListener`, `@Scheduled`); Holon `Context` still preferred; inject via constructors
- `org.flywaydb.*`, `org.postgresql.*`, `org.junit.jupiter.*`, `org.testcontainers.*`, `com.microsoft.playwright.*`
- `com.vaadin.flow.signals.*` — Vaadin Signals (`ValueSignal`, `ListSignal`, `SharedValueSignal`, `SharedListSignal`, `SharedNumberSignal`, `Signal`) when reactive state propagation is needed (see §"Vaadin Signals" in `references/holon-vaadin-ui.md` for the decision table)

### Banned — refuse to emit

- `com.holonplatform.core.property.PropertyBox` — **use `Bean` + `BeanPropertySet` exclusively**
- `jakarta.persistence.*` / `javax.persistence.*` — unless Holon JPA Datastore is explicitly required and justified. When JPA code *is* justified, the JPA anti-pattern guardrail (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`) becomes mandatory: 🛑 findings (EAGER fetch, `CascadeType.ALL`/`REMOVE` on `@ManyToOne`, `@Enumerated` domain enums, missing `@Version`, Lombok `@Data` on entities, N+1 loops, custom repository methods, `repository.save()` for writes, `open-in-view=true`, `ddl-auto=update`) must **never** be emitted — rewrite or stop and ask the developer
- `org.springframework.data.jpa.*`, `org.springframework.data.repository.*`
- `org.springframework.web.bind.annotation.*` (no Spring MVC — Vaadin is the UI)
- `org.springframework.beans.factory.annotation.Autowired` — use **constructor injection**
- `com.vaadin.flow.component.*` / `com.vaadin:vaadin-core` — **BANNED** (raw Vaadin core components); stop and ask the developer if no Holon equivalent exists

## Screens, not views

A use case is the unit of work, not a view. One use case may be a whole screen, a tab, a card, a
button that opens a dialog, a filter chip, a column, or no UI at all, and one screen serves several
use cases. Implementing each use case as its own view produces dozens of near-duplicate views.

Read `docs/architecture/screens.md` (the project's screen map) **before writing any view**:

| The map says the use case is | Do |
|---|---|
| a **3 views** screen's CRUD (list, detail, new) | create or complete those routes, once for the entity |
| a tab, card, chip, column or action of a screen | **add it to the existing view** of that screen; create no route |
| a **Page** | one view at the route the map gives |
| **No UI** (a job) | write the service or scheduled job only; no view |

- **Never create a view the map does not name.** A use case that is not in the map, or a screen that
  needs a route the map does not list: **stop and ask** the user to update the map (or to say where it
  belongs); do not invent a screen.
- A screen is built the first time one of its use cases is implemented. Later use cases of the same
  screen **change that view**; check what already exists in the feature package before writing.
- Take the route, the roles and the side-navigation section from the map; do not choose your own.
- If the project has **no screen map**, say so before writing a view: without one this skill will
  create a view per use case. Ask the user whether to write the map first; the format is in [`references/screens-template.md`](references/screens-template.md).
- Report in the summary which screen the use case went on and what was added to it.

## Pre-Emit Checklist

- [ ] **Screen map**: the use case was found in `docs/architecture/screens.md`, and the code went on that screen; no view, route or menu item exists that the map does not name; a use case that the map lists as a tab, card, chip or action created no route
- [ ] No `PropertyBox` in emitted code
- [ ] **Feature packages**: bean in `com.example.<app>.<feature>.bean`, model in `.model`, service in `.service`, views in `.views`; no top-level `domain/`, `service/`, or `ui/` layer packages
- [ ] Services use `BeanDatastoreHelper<T>` for all persistence operations; raw `Datastore` / `BeanDatastore` query chains used only when `BeanDatastoreHelper` has no equivalent (with `// FALLBACK:` comment)
- [ ] A `<Entity>Model` interface exists with `BeanPropertySet` and typed `PathProperty` constants — no raw string property names in service code
- [ ] **Screen builders**: every list, detail and create/edit screen is declared with `Components.entityList` / `entityDetail` / `entityForm` (`EntityFormDefinition`) in a `final` `EntityListView` / `EntityDetailView` / `EntityFormView` with `@Route` and a `static definition(service)` passed to `super(...)`; the detail is built from the list's `definition(...)`, the form names its list; real routes for `.route/.detail/.create`; no `VerticalLayout`/`Div` assembly, no phone-only tree, no `allRowsVisible`; `EntityFormPanel` / `Components.listing` / `PropertyListing` / `PropertyForm` only with `// FALLBACK:` (see [`references/screen-builders.md`](references/screen-builders.md)); **no** `FormLayout` + individual `Input` fields for any form screen
- [ ] **Status colour and formatting**: one `Map<String, AccentColor>` per entity (`Highlight.AccentColor`); no colour literals; money, dates and initials through `UIUtils`; no per-entity `FooUi`/`FooUtils` helper; custom blocks only through `.layout(...)` and rendered on every screen size
- [ ] **Permissions bridge**: one `AccessPolicy.use(...)` adapter delegates to the holon-saas `TenantPermissionService.currentUserHasPermission` (Holon `AuthContext.isPermitted` without holon-saas), and `EntityService.useCacheScope(...)` is installed in a multi-tenant app; the form's `.resource(...)`, the list's `.requires(...)` and the service's `<resource>:CREATE|UPDATE` check use the same resource name
- [ ] **Lazy loading**: the list's `DataSource.fetch(offset, limit, text, filter, sort)` honours `offset` and `limit` (service delegates to `BeanDatastoreHelper.findSlice(offset, length, ...)` or an equivalent `restrict(limit, offset)`) and `count(filter)` is a bounded `COUNT`; **never** load all rows, never `svc.findAll()` in a fetch
- [ ] All form validation constraints (`@NotNull`, `@NotBlank`, etc.) are declared on the bean — no manual `.required(...)` / `.withValidator(...)` calls inside `EntityFormPanel`; use `.autoRequiredIndicators(true)` on the form builder
- [ ] No Java enum types used for domain values — every categorical value (status, type, tier, category) is represented as a `Long` FK referencing a lookup table; each lookup combobox uses `.allowCustomValues(true)` with an `onCustomValueSet` listener that calls `svc.findOrCreate(label)` to persist new entries
- [ ] No `@Autowired` — dependencies injected via constructors
- [ ] `@Service` / `@Component` / `@Repository` used only when Spring lifecycle is required (else prefer Holon `Context`)
- [ ] No Spring MVC annotations
- [ ] No Spring Security imports (filter-chain only + justification if needed)
- [ ] No `jakarta.persistence` without Holon JPA Datastore + justification
- [ ] **JPA anti-pattern guardrail** — if any JPA code or `spring.jpa.*` property was emitted, it was scanned against `../../rules/jpa-anti-patterns.md` (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`): zero 🛑 findings, every ⚠️ carries a `// JPA-WAIVER(<id>):` comment, and the guardrail report is printed in the final summary
- [ ] No raw Vaadin core components (`com.vaadin.flow.component.*`) — if no Holon equivalent exists, **stop and ask the developer** before writing any code
- [ ] Vaadin Signals (`com.vaadin.flow.signals.*`) are used **only** when the problem is reactive state propagation — session-local UI flags (`ValueSignal`), cross-session live values / counters / feeds (`SharedValueSignal`, `SharedNumberSignal`, `SharedListSignal`) — **not** for standard CRUD that comes from the Datastore; `SharedXSignal` instances are declared as `@Bean` (application-scoped) and injected via constructor; `ValueSignal` / `ListSignal` are view-field-level only; all effects use `Signal.effect(component, …)` — never `Signal.unboundEffect(…)` in views
- [ ] Services use constructor injection for `Datastore` and other dependencies; no `@Autowired`, no `Context.get()` in application code
- [ ] Views are thin — persistence/business logic lives in a `*Service` class
- [ ] Bean state validated before `Datastore.save(...)`; errors surfaced via `NotificationUtil.notificationError(...)` or `NotificationBuilder.create().error()...build().open()` (both from `com.holonplatform.vaadin.flow`); SLF4J logging
- [ ] Auth guard (`@Authenticate` + `@RolesAllowed` on the class, plus `AuthContext.require().isPermitted(...)` in `beforeEnter`) on every route that needs a role
- [ ] `BeanPropertySet` constant is `public static final`
- [ ] Views use `@Route(value = "...", layout = MainLayout.class)` for the app shell
- [ ] Input toolbars use `FormLayoutBuilder.create().responsiveSteps(...).add(...).build()` — not a bare `HorizontalLayout`
- [ ] Action buttons use semantic variant methods on `ButtonBuilder.create()`: `.primary()`, `.error()`, `.secondary()`, `.tertiary()` — **not** raw `ButtonVariant.LUMO_*` enum
- [ ] Notifications use `NotificationUtil.notificationSuccess/Error(...)` or `NotificationBuilder.create().success()/error()...build().open()` — both from `com.holonplatform.vaadin.flow`; **not** raw Vaadin `Notification` with `NotificationVariant`
- [ ] **UI source**: every component and every style comes from the Holon Vaadin Flow library (`holon-vaadin-flow`, `iyen-core`) — see `rules/holon-stack.md`, "UI source". No new component class, no CSS written, no colour, font or spacing hard-coded in Java. If the library lacks something, **stop and ask**; the gap is library work, not a reason to write CSS. Stylesheets the library itself ships (for example `context://grid-cell.css`) may be loaded
- [ ] **I18N** — every user-visible string uses `Localizable.of(fallback, key)` or `LocalizationContext.require().getMessage(key, fallback)`; no raw literals, no Vaadin `getTranslation(...)`
- [ ] **`@Caption`** — every user-visible bean field has `@Caption(value = "<fallback>", messageCode = "<domain>.<field>")`; mandatory fields also have `@NotNull`; `ListingBundle`/`EntityFormPanel` resolve labels automatically from these annotations
- [ ] **A11Y** — every input has a visible `.label(...)`, icon-only buttons have `aria-label`, grids have `aria-label` + translated column headers (from `@Caption`) + empty-state text, dialogs restore focus on close, skip-to-content link present in `MainLayout`
- [ ] All `Instant`-typed bean fields map to `TIMESTAMPTZ` columns in the Flyway migration; no `LocalDateTime` used for stored timestamps
- [ ] User timezone is captured at session start in `MainLayout.onAttach` via `ExtendedClientDetails`; a `sessionZone()` helper resolves it from `VaadinSession`; all displayed `Instant` values are converted to `ZonedDateTime` using the session zone; all user-entered date-time values are converted back to `Instant` with `localDateTime.atZone(sessionZone()).toInstant()` before save
- [ ] Displayed timestamps use `DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM).withLocale(LocalizationContext.require().getLocale()).withZone(sessionZone())` — no hard-coded pattern strings for date formatting
- [ ] Date-range Datastore filters convert user-supplied `LocalDate` bounds to `Instant` via `localDate.atStartOfDay(sessionZone()).toInstant()` before passing to `TemporalProperty` filter expressions
- [ ] **AppBar defaults**: the app shell (`MainLayout`/`AppShellLayout`) has a working global search field, a notifications bell, a user avatar with a working Sign out action, and a language switcher — the last two built via `customizeEnd(...)` since `.languages(...)`/`.user(...).menu(...)` render but do not wire clicks (see [`references/app-shell-defaults.md`](references/app-shell-defaults.md))
- [ ] **Sign-up and landing**: sign-up success is a `Notification` on the sign-up page followed by navigation to the sign-in screen (no separate page, no automatic sign-in); `/` leads to the sign-in screen; the public pages show the application's own name, not the library placeholder; public routes and the library's CSS paths are reachable before sign-in (see [`references/app-shell-defaults.md`](references/app-shell-defaults.md), "Public pages")
- [ ] **Two-locale i18n**: `messages.properties` (English default) plus a `messages_<lang>.properties` sibling for every additional supported language, same key set, `.encoding("UTF-8")` on the `MessageProvider`, and a `LocalizationContext` wired per Vaadin session (see [`references/app-shell-defaults.md`](references/app-shell-defaults.md))
- [ ] **Nothing is left in English in another language**: beyond the strings you wrote, three kinds of text must be translated in *every* bundle, and the page must be scanned in each language to prove it (see [`references/app-shell-defaults.md`](references/app-shell-defaults.md), "Texts that are not yours"): (1) the **message codes of the library** (`grid_toolbar.*`, `listing_bundle.*`, `listing.*`, `pagination.*`, `page_size_selector.*`, `filter.*`, `chip_group.*`, `alert_dialog.*`, `dialog.*`, `notification.*`, `form_footer.*`, `wizard.*`, `sheet.*`, `utils.*`): the library ships English fallbacks only, so each code a screen can reach needs a key in `messages.properties` and in every `messages_<lang>.properties`; (2) the **built-in texts of Vaadin components** (breadcrumbs "More items", side-nav toggle, menu-bar overflow, drawer toggle), which have no message keys and are set through `CoreUIUtils.localizeBreadcrumbs/localizeSideNav/localizeMenuBar` and the drawer toggle's aria label; a new Vaadin component with an `*I18n` class needs the same helper, in the library, not a one-off in a view; (3) **dates and times**, formatted with the locale of `LocalizationContext`, never `UI.getLocale()` (it stays `en_US`)
- [ ] The English fallback in code equals the value in `messages.properties` for every key (a mismatch means the file, not the code, is the truth), and a column header or field label comes from `@Caption` on the bean through its `<Entity>Model`, never from a second `text(...)` in the view
- [ ] After changing `messages*.properties`, the change is applied with `vaadin-dev apply`, not only `restart` (only `apply` copies changed resources into `target/classes`), and after `mvn install` of a library its **whole** output is read: a filtered build that prints nothing can still have failed, and the app then runs the old jar
- [ ] Full compilation verified (`./mvnw compile` or `./gradlew compileJava`)
- [ ] **Native mobile look**: the view was checked at 390px (iPhone and Pixel user agents, light and dark) against the references in [`../native-look/references/`](../native-look/references/SPEC.md); no per-view CSS for type, spacing, radius, colour or bars — run `/native-look UC-XXX` if anything differs; see [`../../rules/native-look.md`](../../rules/native-look.md)
- [ ] **Demo data seeded** (`demo` Spring profile, `src/main/resources/db/demo-seed/V9NN__demo_seed_<entity>.sql`, 5–10 realistic rows per entity + at least one row per lookup table) — see [`references/demo-data-and-visual-verification.md`](references/demo-data-and-visual-verification.md)
- [ ] **Mandatory visual verification performed**: app run with the `demo` profile, implemented view(s) screenshotted with data loaded, compared region-by-region against the mockup and its Visual Region Inventory **when the project has one**, otherwise against the use case flows and the screen map — no region rendered empty; screenshots + comparison notes attached to the final report
- [ ] **Phone screen**: a list or detail screen has a phone version that is not the desktop page made narrow. Before it is built, its phone mockup (`mockups/<area>/crm-mockup-mobile`, see `/native-look` Step 1) is approved by the user; everything the desktop shows is on the phone, on the list or on the screen a row opens; the work is checked with `/native-look UC-XXX`
- [ ] **Implementation status reported**: the report lists every flow and rule you touched as built, verified or tested, the open decisions and the next step; the use case file is not edited (run directly, outside `/use-case-implement`, you may update its `## Implementation status` section; never `Done`, `Tested` or `Automated` without `/use-case-coverage`)

## Workflow

0. **Find the screen** (see "Screens, not views" below). Read the project's screen map, `docs/architecture/screens.md`, and locate the row that lists `UC-XXX`. Implement the use case **on that screen**.
1. Read the use case specification from `docs/use_cases/UC-XXX-*.md`, **including its `## Implementation status` section at the end** (what is built, the open decisions, what comes next): build what that section leaves open, and leave built work alone
2. Read the entity model from `docs/entity_model.md`
3. Read `holon-persistence/references/bean-model.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/bean-model.md`) — JavaBean conventions
4. Read `holon-persistence/references/datastore-patterns.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/datastore-patterns.md`) — Datastore query/save/delete
5. Read [`references/screen-builders.md`](references/screen-builders.md) — **the default way to declare a list, detail and form screen** (then [`references/holon-vaadin-ui.md`](references/holon-vaadin-ui.md) for the fallback component patterns and everything outside a screen builder)
6. Read [`references/component-dictionary.md`](references/component-dictionary.md) — Holon ↔ Vaadin component map with I18N keys and A11Y rules
7. Read [`references/configurator-api.md`](references/configurator-api.md) — fluent builder/configurator methods every Holon builder already inherits (size, style, visibility, label, tooltip, ARIA, icon, click/focus/key listeners, read-only/required, etc.)
8. Read [`references/security-patterns.md`](references/security-patterns.md) — Holon Auth patterns
9. Read [`references/context-wiring.md`](references/context-wiring.md) — Holon Context wiring
10. Read [`references/navigation.md`](references/navigation.md) — `Navigator.get()`, `@QueryParameter`, `@OnShow`, URL sync
11. Read [`references/error-handling.md`](references/error-handling.md) — validation errors, optimistic-lock conflicts, global error views
12. Read `holon-persistence/references/audit-wiring.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/audit-wiring.md`) — populating audit fields in the service layer
13. Read [`references/app-configuration.md`](references/app-configuration.md) — `application.yml`, BOM imports, JVM flags
14. Read [`references/architecture.md`](references/architecture.md) — package-by-feature layout, co-location rules, identity vs domain separation, when to add a service layer
15. Read [`references/app-shell-defaults.md`](references/app-shell-defaults.md) — mandatory AppBar elements (search, notifications, user/sign-out menu, language switcher) and the two-locale i18n bundle + `LocalizationContext` wiring
16. Check existing code for patterns and conventions
16. **Feature package**: the feature name is the screen's entity from the screen map (e.g. `customer`, `invoice`); without a map, derive it from the use case. Classes produced in steps below go in the role sub-packages of that feature: `com.example.<app>.<feature>.bean` (JavaBeans), `.model` (`<Entity>Model`), `.service` (services), `.views` (views, dialogs, forms) — these four names, exactly. Classes another role package uses are `public`. Genuinely cross-cutting classes (application shell, auth config, the audit base class or `AuditUtil`/`AuditedBean`) go in `com.example.<app>.shared`. **Never create `domain/`, `service/`, or `ui/` layer packages** — a role package exists only below a feature, so the feature-package rule stays enforceable.
17. **Domain + Model**: create or update JavaBean(s) in `<feature>.bean` (the `<Entity>Model` in `<feature>.model`) with `@DataPath` / `@Identifier`, `@Caption(value, messageCode)` on **every** user-visible field, and all Jakarta Bean Validation constraints (`@NotNull`, `@NotBlank`, `@Size`, `@Min`, `@Max`, `@Email`, etc.) on mandatory/constrained fields; add the five **audit & version fields** (`createdBy`, `createdDate`, `lastModifiedBy`, `lastModifiedDate`, `version`) as documented in [`references/bean-model.md`](references/bean-model.md) §"Audit & Version fields" — these are **mandatory** on every domain bean; how the bean gets them depends on the project — extend the existing audit base class when Spring Data auditing is wired (holon-saas), otherwise implement `AuditedBean`; read [`references/audit-wiring.md`](references/audit-wiring.md) §"Which mode" first; create a companion `<Entity>Model` interface with `BeanPropertySet` and typed `PathProperty` constants for every bean field (exclude audit fields from `LISTING_SUBSET` and `FORM_SUBSET`). **Infer lookup entities**: if the use case or entity model contains any dropdown / combobox or categorical field (status, type, tier, category, industry, country, department, etc.), **always** create a dedicated lookup JavaBean + Model + Service + Flyway migration for each — there are no Java enum types for domain values; link the parent entity via a `Long` foreign-key `id` field. Every lookup service must expose a `findOrCreate(String label)` method (see `references/datastore-patterns.md`) so users can freely type new values.
18. **Service**: implement service class using `BeanDatastoreHelper<T>` in the `<feature>.service` package; in a project without Spring Data auditing call `AuditUtil.stampCreate(bean)` before INSERT and `AuditUtil.stampUpdate(bean)` before UPDATE; where auditing is wired, **never stamp by hand** (see [`references/audit-wiring.md`](references/audit-wiring.md)); use `BeanDatastoreHelper` methods for all queries; fall back to raw `BeanDatastore` only when `BeanDatastoreHelper` has no equivalent method (inject `Datastore` via constructor; a `@Service` with constructor injection is allowed when Spring lifecycle is required)
19. **View**: implement the screens in the `<feature>.views` package with the **screen builders** (read [`references/screen-builders.md`](references/screen-builders.md) first; `@Route(layout = MainLayout.class)`; list, detail and form each a `final` view with `static definition(service)`; `Components.listing(T.class)` / `EntityFormPanel.bean(T.class)` only as a marked fallback — **never** assemble `FormLayout` + individual `Input` fields; where a creatable lookup combobox is needed inside such a fallback form, or a screen builder offers `s.choices(...)` for the fixed set, use what the builder offers first; bind each lookup-entity field as a **creatable combobox**: `Input.singleSelect(Long.class).items(svc.findAll(), ...).allowCustomValues(true).onCustomValueSet(v -> { Long id = svc.findOrCreate(v); ... })` — see `references/component-dictionary.md` §5 and `references/holon-vaadin-ui.md` "Lookup-entity combobox"; all validation comes from bean annotations + `.autoRequiredIndicators(true)`, semantic button variants (`.primary()`, `.error()`, etc.) on all buttons, Holon Auth guards); use `Navigator.get().navigateTo(...)` for all programmatic navigation — see [`references/navigation.md`](references/navigation.md); catch `ValidationException` and `DataAccessException` in save callbacks — see [`references/error-handling.md`](references/error-handling.md); **for reactive UI-local state** (loading flag, form mode toggle, selected-row state shared between panels) use `ValueSignal<T>` + `Signal.effect(component, …)`; **for real-time cross-session state** (live counters, shared values, live feeds) use `SharedNumberSignal` / `SharedValueSignal<T>` / `SharedListSignal<T>` declared as `@Bean` and injected via constructor — see [`references/holon-vaadin-ui.md`](references/holon-vaadin-ui.md) §"Vaadin Signals"
20. **App shell defaults**: ensure the app shell has a working global search field, notifications bell, user avatar with a working Sign out action, and a language switcher (English + at least one additional locale), plus the matching `messages_<lang>.properties` bundle and `LocalizationContext`/`I18NProvider` wiring — see [`references/app-shell-defaults.md`](references/app-shell-defaults.md); this is required even on the first use case implemented in a new app, since it defines the app-wide shell
21. **Error views**: ensure `NotFoundView`, `InternalErrorView`, and `AccessDeniedView` exist in `shared` (see [`references/error-handling.md`](references/error-handling.md))
21. **Theme and responsiveness**: take both from the library. Load only the stylesheets the library provides (`@StyleSheet(Lumo.STYLESHEET)` on the `AppShellConfigurator`, plus any bundled `context://...` sheet a builder asks for); do **not** use the deprecated `@Theme("<app-name>")` annotation, and **do not write CSS** (no `styles.css` additions, no `@media` rules, no token overrides). Responsive behaviour comes from the component APIs (`ResponsiveDiv`, `FormLayout.responsiveSteps(...)`, `MasterDetailLayout`, `mobileViewColumn`). If a layout cannot be expressed that way, **stop and ask**: it is a gap in the library to be filled there, not in this project - see `rules/holon-stack.md`, "UI source".
22. **Timezone**: ensure `MainLayout.onAttach` calls `UI.getCurrent().getPage().retrieveExtendedClientDetails(...)` and stores the resulting `ZoneId` in `VaadinSession` as `"userTimezone"`; add a `sessionZone()` static helper; verify all `Instant` display conversions and all save-path `LocalDateTime → Instant` conversions are present — see `references/holon-vaadin-ui.md` §"Timezone-aware display"
23. Run the Pre-Emit Checklist — fix any violation before proceeding
24. Verify the full implementation compiles successfully
25. **Seed demo data** (`demo` Spring profile + `src/main/resources/db/demo-seed/V9NN__*.sql`) so the view is never verified against an empty database — see [`references/demo-data-and-visual-verification.md`](references/demo-data-and-visual-verification.md)
26. **Mandatory visual verification**: run the app with the `demo` profile, screenshot every implemented view with data loaded, and compare region-by-region against the mockup (if one exists) or the use case's expected layout. Fix and re-verify before reporting completion — do not declare the use case implemented on the strength of compilation alone
27. **Implementation status**: read the `## Implementation status` section of the use case file, when it has one, before writing anything. At the end, report each flow and rule you touched as **built** (the code exists), **verified** (you ran it in the application and saw it work) or **tested**, with the open decisions and the Next list. **Run from `/use-case-implement`, edit no file under `docs/`** — the report is the record, and `/use-case-spec UC-XXX` adds the section. Run directly, update the section yourself (template below) and set `Status:` to `Implemented`; never `Done`, `Tested` or `Automated`: only `/use-case-coverage` suggests them.

## Resources

- `holon-persistence/references/bean-model.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/bean-model.md`) — `@DataPath`, `@Identifier`, `BeanPropertySet`
- `holon-persistence/references/datastore-patterns.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/datastore-patterns.md`) — query, save, delete idioms
- [`references/screen-builders.md`](references/screen-builders.md) — `Components.entityList/entityDetail/entityForm`, the `DataSource` contract, status colours, `UIUtils`, custom blocks, the `AccessPolicy` ↔ `AuthContext` bridge, verification at phone widths — **the default for every screen**
- [`references/holon-vaadin-ui.md`](references/holon-vaadin-ui.md) — (fallback patterns) `Components.input.*`, `ListingBundle`, `EntityFormPanel`, responsive layout (`AppLayout`, `FormLayout`), button variants, theme CSS, **Vaadin Signals (reactive state)** — `ValueSignal`, `SharedValueSignal`, `SharedNumberSignal`, `SharedListSignal`, `Signal.effect()`
- [`references/component-dictionary.md`](references/component-dictionary.md) — authoritative Holon component dictionary with correct class names, package paths, real API snippets, I18N conventions, and A11Y rules — **read this before emitting any component**
- [`references/configurator-api.md`](references/configurator-api.md) — the fluent configurator mix-ins (`ComponentConfigurator`, `HasSizeConfigurator`, `HasStyleConfigurator`, `HasLabelConfigurator`, `HasTooltipConfigurator`, `HasAriaLabelConfigurator`, `ClickNotifierConfigurator`, `InputConfigurator`, …) that every Holon builder already inherits — use these fluent methods instead of raw Vaadin `getElement()` / `setWidth` / `addClassName` calls
- [`references/security-patterns.md`](references/security-patterns.md) — `Realm`, `AuthContext`, `@Authenticate`, `@RolesAllowed`, role/permission model
- [`references/context-wiring.md`](references/context-wiring.md) — `Context.get()`, Holon Spring Boot auto-config, fallback policy
- [`references/navigation.md`](references/navigation.md) — `Navigator.get()`, `@QueryParameter`, `@OnShow`, URL sync, lifecycle
- [`references/error-handling.md`](references/error-handling.md) — `ValidationException`, `DataAccessException`, optimistic-lock, global error views
- `holon-persistence/references/audit-wiring.md` (in plugin `aiup-holon`: glob `**/holon-persistence/references/audit-wiring.md`) — `AuditUtil`, `AuditedBean`, populating audit fields in the service layer
- [`references/app-configuration.md`](references/app-configuration.md) — `application.yml`, BOM imports, JVM timezone flag, Holon autoconfiguration notes
- [`references/architecture.md`](references/architecture.md) — package-by-feature layout, co-location rules, identity vs domain separation, when to introduce a service layer, ArchUnit enforcement
- `../../rules/jpa-anti-patterns.md` (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`) — JPA/Hibernate anti-pattern catalog + the blocking guardrail protocol to run whenever JPA code is emitted
- [`references/app-shell-defaults.md`](references/app-shell-defaults.md) — mandatory AppBar elements (search, notifications, user/sign-out menu, language switcher), the `customizeEnd(...)` workaround for the inert `.languages(...)`/`.user(...).menu(...)` builder methods, and the two-locale i18n bundle + `LocalizationContext` wiring
- [`references/demo-data-and-visual-verification.md`](references/demo-data-and-visual-verification.md) — mandatory demo data seeding + screenshot-based visual verification gate, and what "matching the mockup" does and doesn't mean
- If configured, use the Vaadin MCP server (`https://mcp.vaadin.com/docs`) for Vaadin 25 component docs
- If configured, use the JavaDocs MCP server (`https://www.javadocs.dev/mcp`) for Holon Platform API
- See `../../rules/mcp-servers.md` (in plugin `aiup-holon`: glob `**/rules/mcp-servers.md`) to configure MCP servers

## Related skills

- **`/ai-assistant UC-XXX`** — after implementing the use case, layer on an AI-powered chat
  assistant (natural-language querying over this use case's data) using the free
  `vaadin-ai-core-flow` module and a Holon Datastore-backed custom `AIController` /
  `DatabaseProvider`.

## Implementation status template

Add this at the end of a use case file that has no such section. Rows: the main scenario, every alternative flow, each business rule the use case owns, each requirement it cites that has a testable claim, and **Tests**.

```markdown
## Implementation status

Kept up to date by whoever builds or checks a flow. The Administrator edits the table and "Next"; the agent reads them first and updates them when a flow changes. Values: **not started**, **built** (the code exists), **verified** (run in the application and seen to work), **tested** (a `@UseCase` test covers it). The `Status:` line at the top says `Done` or `Tested` only when every row is tested and `/coverage-check` has passed.

| Item | State | Note |
|---|---|---|
| Main scenario, steps 1 to N | not started | |
| A1: <name> | not started | |
| BR-NNN: <name> | not started | |
| Tests | not started | |

### Open decisions

- None.

### Next

1. <the first thing to build or check>
```
