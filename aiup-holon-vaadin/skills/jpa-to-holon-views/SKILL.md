---
name: jpa-to-holon-views
description: Create the Holon Vaadin Flow screens for a JPA entity: an EntityListView, an EntityDetailView (list as its master pane, panels and tabs) and an EntityFormView, declared with the iyen-core screen builders so desktop and phone come from one declaration. Use when asked to build or add views for an entity.
argument-hint: "[EntityName or package path]"
---

# JPA Entity → Holon Views

Implement the use case specified by $ARGUMENTS for a JPA entity.

A use case is the unit of work, not a view. A single use case may produce one view, several views, or no UI at all — let the spec drive that, and keep tests grouped per use case as defined by `/use-case-test`.

> **Screen builders only.** A list, detail and create/edit screen is **declared**, never assembled:
> `Components.entityList(...)` / `entityDetail(...)` / `entityForm(...)` in an `EntityListView` / `EntityDetailView` /
> `EntityFormView` that overrides `define()` (or `defineShared()`). Read
> [`../holon-vaadin-flow-ui/references/screen-builders.md`](../holon-vaadin-flow-ui/references/screen-builders.md) and copy
> the shapes from [`../entity-flow-views/references/skeleton.md`](../entity-flow-views/references/skeleton.md); the master
> region map is [`../holon-vaadin-flow-ui/references/html-to-holon-component-map.md`](../holon-vaadin-flow-ui/references/html-to-holon-component-map.md).
> Hand-built `MasterDetailLayout` / `ListingBundle` / `ResponsiveDiv` views, and separate desktop and mobile
> methods, are not produced by this skill.

---

## ⚠️ Technology Constraints

### ✅ Required — use these exclusively

| Concern | API to use |
|---|---|
| Data model / value carriers | **JPA entity beans** with **`BeanPropertySet`** introspection |
| Data access (queries, saves, deletes) | A standalone Spring **service over `BeanDatastoreHelper`** (`fetch`, `count`, `positionOf`, `findById`, `findFirst`, `save`) — see `holon-persistence` |
| Authentication & authorisation | **Holon Platform Security** (`AuthContext`, `Realm`, `@Authenticate`, `AccessPolicy` for `<resource>:CREATE|UPDATE`) |
| List screen | `Components.entityList(Bean.class)` with `.rows(service::fetch).count(service::count).positionOf(service::positionOf)` |
| Detail screen | `Components.entityDetail(new <E>ListView(service).define())` — `heroStrip`, `panel`s, `tab`s, `editFormDefinition` |
| Create / edit | `Components.entityForm(Bean.class, Bean::new)` / `EntityFormDefinition` with `formStep(...)`, `saveEntity` |
| Tables or forms inside a part of a screen | `Components.listing(Bean.class)` (`ListingBundle`), `EntityFormPanel.bean(Bean.class)` (`.readOnly()` for display) — each in a `panel` |
| Filter chips, KPI cards, status colour | `.chips(...)`, `Components.highlight(...)`, one `Map<String, AccentColor>` + `.statusTones(...)` |

### 🚫 Forbidden — never use these

- **Raw Vaadin components** (`TextField`, `Grid`, `FormLayout`, `Binder`, `Button` instantiated directly, etc.) — always the Holon / iyen-core builders; **no new component class and no CSS written** (`../../rules/holon-stack.md`, "UI source"). When the library cannot express a need, stop and ask the developer.
- `MasterDetailLayout` / `ResponsiveDiv` / `Sheet` assembly for a normal list/detail: the screen builders provide the phone and desktop presentations.
- **Nothing bare in a tab**: a `KeyValueList`, `ListingBundle` or `TimelineStepper` in a tab always sits in a `panel`, with its actions in the panel header.
- JPA `EntityManager` / Spring Data `Repository` for queries — use `BeanDatastoreHelper` / `Datastore` only.
- Spring Security annotations/classes for auth logic — use Holon Security only.
- Plain `PropertyBox` as the primary data carrier when a typed bean already exists — use the bean + `BeanPropertySet`.
- A service base class named `EntityService` / module `iyen-spring`: it no longer exists.
- **JPA anti-patterns** — see `../../rules/jpa-anti-patterns.md` (in plugin `aiup-holon`: glob `**/rules/jpa-anti-patterns.md`). A view is where three of them usually appear, and all three are 🛑 blockers:
  - `JPA-031` — `findAll()` inside the list's `rows` callback. Page with `findStableSlice(limit, offset, …)` in the service's `fetch`.
  - `JPA-030` — dereferencing a lazy association inside a renderer / loop over rows (N+1, or `LazyInitializationException` once the transaction has closed). Project the needed fields into the bean instead.
  - `JPA-038` — `@Transactional` on a `@Route` class. Transactions belong in the service.
  Additionally, `JPA-035`/`JPA-036`: any lazy `Stream<T>` handed to `rows` must be consumed inside `@Transactional(readOnly = true)` and closed (the demo service `.toList().stream()`s inside the transaction).

> Run the guardrail protocol from `../../rules/jpa-anti-patterns.md` before emitting each view, and print the guardrail report (or `✅ clean`) in the final summary.

> If you are unsure whether a class belongs to raw Vaadin or to the Holon library, check the package:
> `com.iyensoft.vaadin.flow.*` and `com.holonplatform.vaadin.flow.*` ✅ &nbsp;&nbsp; `com.vaadin.flow.component.*` directly ⛔

---

## Input

1. The use case document itself (in `docs/use_cases/`)
2. Related use cases
3. `docs/entity_model.md` — **always read this before writing any data-access code**
4. `docs/architecture/screens.md` if present: add to the screen it names; never create a view, route or menu item the map does not
5. Any images or other resources provided for the use case

---

## Standard Three-Screen Pattern

Every entity that needs a UI is declared as three route classes, one responsive declaration each. Let the spec drive the
routes; the structure is fixed. **Desktop and phone are never separate classes.**

| Class | Extends | Declares |
|---|---|---|
| `<E>ListView` | `EntityListView<E>` | `define()`: `.rows/.count/.positionOf`, `.title`, `.header`, `.chips`, `.statusTones`, desktop columns and phone media rows via `.on(...)`, `.create(...)` |
| `<E>DetailView` | `EntityDetailView<E>` | `define()`: `entityDetail(new <E>ListView(service).define())`, `.entityLookup`, `.initialEntity`, `.header`, `.heroStrip`, `.panel(...)`, `.tab(...)`, `.editFormDefinition(new <E>FormView(service).defineShared())` |
| `<E>FormView` | `EntityFormView<E>` | `defineShared()`: `formStep(title, subtitle, ...)`, `saveEntity`, `returnToList` (create and edit in one class) |

> 📐 **Responsiveness comes from the builders** (`DesktopListPresentation`, `PhoneListPresentation`, the phone detail
> and form presentations). A layout they cannot express is a gap in the library: stop and ask. **No CSS `@media` rules
> are written.**

**Shape (full versions in `../entity-flow-views/references/skeleton.md`):**

```java
@PageTitle("Entities")
@Route(value = "entities", layout = MainLayout.class)
public final class EntityListView extends com.iyensoft.vaadin.flow.internal.components.entity.EntityListView<Entity> {

    private final EntityServiceImpl service;          // your standalone service (name it after the entity)
    public EntityListView(EntityServiceImpl service) { this.service = service; }

    @Override
    protected EntityListBuilder<Entity> define() {
        return Components.entityList(Entity.class)
                .rows(service::fetch).count(service::count).positionOf(service::positionOf)
                .route(EntityListView.class).detail(EntityDetailView.class)
                .title("Entities")
                .chips("All", null)
                .searchPrompt("Search")                 // ≤ ~15 characters
                .create("New entity", new EntityFormView(service).defineShared());
    }
}
```

```java
@Route(value = "entities-detail", layout = MainLayout.class)
public final class EntityDetailView extends com.iyensoft.vaadin.flow.internal.components.entity.EntityDetailView<Entity> {

    private final EntityServiceImpl service;
    public EntityDetailView(EntityServiceImpl service) { this.service = service; }

    @Override
    protected EntityDetailBuilder<Entity> define() {
        return Components.entityDetail(new EntityListView(service).define())
                .entityLookup(id -> service.findById(Long.parseLong(id)))
                .initialEntity(service::findFirst)
                .heroStrip(EntityDetailView::hero)
                .panel("Details", e -> Components.keyValueList().asFields().addItem("Name", display(e.getName())),
                        (e, p) -> p.actions(editButton(e)))        // actions in the panel header, never under the list
                .overviewTabLabel("Overview")
                .tab("Activity", e -> activityPanel(e))            // a tab body is panels, never a bare component
                .editFormDefinition(new EntityFormView(service).defineShared());
    }
}
```

Rename the three classes after the entity (`CustomerListView`, …); the sketch reuses `Entity*` only for illustration, and
the framework base classes are imported by their simple names `EntityListView` / `EntityDetailView` / `EntityFormView`
(a feature class of the same simple name needs the fully qualified base class or a different name, e.g. `CustomerListView`).

---

## Data Model Pattern

Each entity must have a companion `*Model` interface in a `model` sub-package:

```java
public interface EntityModel {

    // BeanPropertySet — introspected from the JPA entity bean
    BeanPropertySet<Entity> PROPERTY_SET = BeanPropertySet.create(Entity.class);

    // Datastore target
    DataTarget<String> TARGET = DataTarget.named("entity_table");

    // Typed property constants — one per mapped field, using the direct sub-types
    // (NumericProperty, StringProperty, TemporalProperty, BooleanProperty), not PathProperty
    NumericProperty<Long> ID   = PROPERTY_SET.propertyNumeric("id");
    StringProperty        NAME = PROPERTY_SET.propertyString("name");
    // … more fields …

    // Sub-sets for listing columns and form fields
    PropertySet<?> LISTING = PropertySet.builderOf(ID, NAME /*, … */).build();
    PropertySet<?> FORM    = PropertySet.builderOf(NAME /*, … */).build();
}
```

Use `BeanPropertySet` instead of hand-crafting a `PropertySet`. The bean's JPA/Bean Validation annotations (`@NotBlank`, `@Column`, `@Caption`, `@Identifier`, `@Sequence`) are picked up automatically.

---

## Implementation Steps

The following steps are mandatory and sequential. **Do not skip or reorder them.**

### Step 1: Read context
- Read `docs/entity_model.md` to understand the entity model before writing any code.
- Read the use case spec and any related specs in `docs/use_cases/`.
- Identify which `BeanPropertySet` / `*Model` definitions already exist and where they live.

### Step 2: Write the code
- Follow the **Standard Three-Screen Pattern** above for every entity that needs a UI.
- Use **`BeanPropertySet.create(Entity.class)`** for the property model; never hand-roll a `PropertySet` when a bean exists.
- The service is a standalone Spring service over `BeanDatastoreHelper` with `fetch`, `count`, `positionOf` (`holon-persistence`, "A service the screen builders read from").
- Use **`.chips(...)`** for filters, `.statusTones(...)` for status colour, `Components.highlight(...)` for KPI tiles, `UIUtils` for money/dates/initials.
- Any table or form inside a part of a screen (`ListingBundle`, `EntityFormPanel`) goes in a `panel`, marked `// FALLBACK: no screen builder for <thing>`.
- Persist and query data exclusively via **`BeanDatastoreHelper` / `Datastore`**.
- Protect routes/actions with **Holon Platform Security** (`@Authenticate`, `AuthContext.require*()`, etc.).
- Whenever you are even slightly unsure about Holon Platform API usage, component behaviour or best practices — look it up in the framework sources, the Javadoc MCP, or the official Holon documentation before guessing. Do **not** rely on memory for API specifics.

### Step 3: Write and run automated tests
- Verify everything that does **not** depend on visual appearance here first — main flow, alternative flows, business rules, and services. Use the fast browserless / `@SpringBootTest` mechanisms; they are far cheaper and faster than driving a browser, so cover as much behaviour as possible this way before touching Playwright.
- Follow the `/use-case-test` workflow and ensure all tests pass before moving on.

### Step 4: Visually verify with Playwright MCP
- **This step is mandatory.** Do not skip it, do not defer it.
- Behaviour is already covered by the automated tests, so use Playwright MCP **only** to verify what those tests can't: layout, spacing, rendering, and visual appearance.
- Follow the visual-verification workflow end-to-end: start the app, navigate every route (desktop and phone viewports 390 / 320), take screenshots, and validate the visual appearance. Don't re-check functional behaviour already covered by Step 3.
- Fix any issues found before moving on.

### Step 5: Iterate
- Keep iterating until everything looks and works great. Prefer great results over finishing quickly.
- On every iteration, re-check the Technology Constraints table above — a review finding a raw Vaadin component, a hand-built layout, CSS, or a bare component in a tab is a blocker.

### Step 6: Commit
- Once all steps are complete and everything works, create a git commit with the changes.

**All steps must be completed before a use case is considered implemented.**
