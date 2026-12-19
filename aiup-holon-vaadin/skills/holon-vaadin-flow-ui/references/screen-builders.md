# Screen builders — the default way to declare a screen

Source of truth: the library's own `AGENTS.md` and `docs/ui-patterns/{README,list,detail,form,lines}.md` in the
`holon-vaadin-flow` repository, and its working screens (`Quotations*`, `Rfq*`, `Customers*` in the demo module).
This file is a distilled copy for generated projects. **When it and the library's docs disagree, the library wins;
say so in the report.** Do not use API the library marks "not yet".

A screen is **declared**, never assembled. The builders produce the desktop table and the phone list/detail/form
from one declaration. Never write a phone-only tree, never `VerticalLayout`/`Div` assembly, never `allRowsVisible`.

| Screen | Builder (always via `Components`) | Route class | Pattern in the library |
|---|---|---|---|
| browse, search, filter many records | `Components.entityList(Type.class, dataSource)` | `EntityListView<T>` | `list.md` |
| one record, its facts and actions | `Components.entityDetail(listDefinition)` | `EntityDetailView<T>` | `detail.md` |
| create and edit a record | `EntityFormDefinition.of(...)` / `Components.entityForm(Type.class, Type::new)` | `EntityFormView<T>` | `form.md` |
| document lines, week grid | `s.lines(...)`, `s.weekGrid(...)` in a form step | | `lines.md`, `week-grid.md` |
| report listing with section/total rows | `Components.listing(...)` with `rowVariants`, `summaryFooter` | | `README.md` |
| threshold / budget rows | `Components.thresholdListing()` | | `list.md` |

Each route class is `final`, carries `@Route(..., layout = MainLayout.class)`, and declares its screen in a
`static definition(service)` method passed to `super(definition(service))`. The detail reuses the list's
`definition(...)` for its master pane; the form names its list. Navigation is by real routes
(`.route(ListView.class)`, `.detail(DetailView.class)`, `.create(label, FormView.class)` or the form definition).

## Data source — always lazy

The list reads through `EntityListBuilder.DataSource<T>` (in `iyen-core`):

```java
Stream<T> fetch(int offset, int limit, String text, QueryFilter filter, QuerySort sort);
long count(QueryFilter filter);
Integer positionOf(T item, String text, QueryFilter filter, QuerySort sort); // one indexed COUNT, null = unknown
```

- The entity service of the feature (`<feature>.service`, built by `/holon-persistence`) implements it. `fetch` pages with
  `restrict(limit, offset)`, orders by `sort` (default sort when null) **made total by the id** so paging and
  `positionOf` agree, and combines the search text with `filter`. Never load all rows.
- **Base class: `com.iyensoft.vaadin.flow.spring.EntityService<T>`** (module `com.iyensoft.vaadin:iyen-spring`, depends on
  `iyen-core`, Spring TX and JPA). A feature service extends it, passing `(Datastore, Bean.class, DataTarget.named("<entity>"))`,
  and declares only `defaultSort()`, `search(String)`, optional `beforeSave(T)` and `resource()` (the permission name,
  default the lower-case class name). It supplies `fetch`, `count` (the unfiltered count is cached a few seconds),
  `count(key, filter)` for KPI cards, `positionOf`, `findById`, `findFirst`, and `save` (enforces
  `<resource>:CREATE|UPDATE` through `AccessPolicy`, then `persist(T)`, which merges by default). **Never override `save`**; to
  write through `BeanDatastoreHelper`, override `persist(T)` only (`holon-persistence` Step 5). Add the dependency
  explicitly; it is not pulled in by `iyen-core`. Queries of your own still use `BeanDatastoreHelper`.
- Reads of the list header, KPI cards and summaries use a bounded `count(filter)` query, never a row total.

## Screen elements a list declares

| Part | API |
|---|---|
| title (navigation label) | `.title("Customers")` — metadata, not visible content |
| header | `.header(total -> Components.materialHeader().breadcrumb(...).headline(...).subtitle(...).build())` — fresh `MaterialHeader` per render |
| filter chips with counts | `.filter("All", null)`, `.filter("Active", STATUS.eq("Active"))` |
| desktop table | `.columns("a", "b")`, `.columnHeader(prop, text)`, `.columnStyler(...)`, `.pageSize(n)` |
| search | `.searchPrompt(text)`, `.phoneSearchPrompt(text)` |
| KPI cards (desktop) | `.stats(() -> Responsive.statRow(tile(...), ...).build())`; phone gets the subtitle summary |
| phone rows | `.mediaRows(item -> MediaRow.avatar(initials, title, subtitle, status, tone, metrics), MediaPresentation.THUMBNAIL)` (presentation is the **second** argument); or `.phoneRow(...)` |
| phone controls | `.resultLabel(noun)`, `.sortOption(label, QuerySort)` (first is default), `.layout(l -> l.title().search().filters().caption().rows())` |
| row beside a desktop detail | `.masterRow(item -> new MasterRow(...))` |
| row/bulk actions (desktop) | `.rowAction(icon, label, [visibleFor,] handler)`, `.bulkAction(icon, label, [appliesTo,] rows -> ...)`, `.destructive*` variants, `.requires("<resource>:UPDATE")` |
| create | `.create(label, FormView.class)` or, with the permission check, `.create(label, FormDefinition)` |
| load error / no access | automatic on a throwing `fetch`; `.errorDetail(...)`, `.permissions(...).accessRequires(...)` |
| own blocks | `.layout(l -> l.title().add(() -> block).rows())` — see "Custom blocks" |
| current criteria for export | `.currentFilter(holder::set)` with `ExportDialog` |

Entities without a status field pass `null, null` for the pill's status and tone, filter on the field that categorises
records, and show it as a plain `statusBadge(value)` on the detail. Counts use `UIUtils.formatUnits(int)`.

## Detail

`Components.entityDetail(ListView.definition(service))` with `.lookup(id -> service.findById(...))`, `.initial(...)`,
`.breadcrumb(...)`, `.header(item -> MaterialHeader...)`, `.hero(item -> Components.heroStrip()...)`,
`.panel(title, item -> Components.keyValueList().asFields().addItem(label, value))`, `.overviewTab("Overview")`,
`.tab("Activity", item -> component)` (declare **at least one tab**, otherwise there is no tab bar and no Overview),
`.tile(icon, label, handler)` (phone), `.action/.primaryAction/.iconAction` (desktop), `.menuAction(...)`,
`.decision(label, icon, tone, handler)` (at most two), `.cover(...)`, `.footer(...)`, `.editForm(FormDefinition)`.
Tabs mount only the selected content; keep persistent state in the entity or service. Visibility overloads
(`visibleFor`) are presentation only: the service still enforces authorisation.

Totals: `TotalsCard` (no `Components` factory) with `addRow(label, value, TotalsRow.Variant.*)`, inside a `.panel(...)`.

## Form (create and edit in one class)

```java
EntityFormDefinition.of(Customer.class, Customer::new, form -> form
        .label("customer")
        .list(CustomerListView.definition(service))
        .defaults(c -> c.setStatus("Lead"))
        .step("Details", "Who they are", s -> s.fields("name", "email"))
        .step("Terms", "How they pay", s -> s.choices("currency", List.of(...)).toggle("active", "Active")))
    .resource("customers")
    .load(id -> service.findById(Long.parseLong(id)))
    .pages(CustomerFormView.class, CustomerFormView.class)
    .save(c -> { service.save(c); return null; });       // return a message to reject the save
```

Route `@Route("customers/form/:id?")`: no id creates, an id edits. Inputs come from the bean (Jakarta validation
annotations become required markers and messages; `@Caption` supplies labels through the `BeanPropertySet`). A property
with a fixed set of values is `s.choices(...)`, never a text field. Include every field the use case lists. A form
opens in a **sheet** when it has fewer than `sheetThreshold()` (default 10) inputs, otherwise as a **page**; override with
`.sheetThreshold(n)` or `.mode(...)`. Steps never collapse on a phone, and fields keep desktop styling (Option B).
Line items: `s.lines(...)` (see the library's `lines.md`).

## Colour, formatting, size

- Colour: `Highlight.AccentColor` (`SUCCESS`, `WARNING`, `ERROR`, `INFO`, `null` = neutral; stripe colours `GREEN`, `RED`,
  `ORANGE`, `BLUE`, `TEAL`, `PURPLE`). Declare **one** `Map<String, AccentColor>` per entity, reused by pill, badge and
  master row. No colour literals, no theme tokens.
- Formatting: `UIUtils.formatMoney / formatMoneyWhole / formatMoneyCompact / formatDate / formatDateShort / ago /
  initials / formatUnits`. No per-entity `FooUi`/`FooUtils` helper; business text belongs on the entity.
- Sizes in CSS use `--native-*` tokens. Phone styling lives only in the library's `native-look.css`.

## Custom blocks

`.layout(l -> l.title().add(() -> block).rows())` on the list, `.layout(l -> l.hero().panel("Customer").add(item -> block).panels())`
on the detail. **Every block must render on every screen size**: never hide one, return an empty component, or branch on
the view mode. A block that does not fit a phone is a gap in the library (a rule in `native-look.css`), not something
to special-case in the view.

## Permissions

The builders show New/Edit by `AccessPolicy` (`iyen-core`, permission `<resource>:CREATE|UPDATE`; the form's
`.resource(...)` and the list's `.requires(...)` use the same name). **Install one bridge** so there is a single source of
truth:

```java
// once, at startup (shared package). holon-saas: tenant permission engine and tenant-scoped counts.
@Bean ApplicationRunner accessWiring(TenantPermissionService permissions) {
    return args -> {
        AccessPolicy.use(permissions::currentUserHasPermission);
        EntityService.useCacheScope(() -> TenantContext.currentTenantId().orElse(""));
    };
}
```

A project without holon-saas asks Holon `AuthContext.isPermitted(permission)` instead and installs no cache scope. Keep
`@Authenticate` / `@RolesAllowed` on every route class. The UI only mirrors the policy; the base `EntityService.save`
enforces it. **Without `useCacheScope` a multi-tenant app shows one tenant the cached counts of another.**

## Fallback

`EntityFormPanel.bean(T.class)` and `Components.listing(T.class)` / `ListingBundle` remain for what no screen builder
fits (an embedded listing in a dialog, a report, an input group inside a tab). Mark each with
`// FALLBACK: no screen builder for <thing>`. A whole list, detail or create/edit screen is **never** a fallback case.

## Verify

1. Compile. Apply with the project's dev loop (the library's is `bash demo/.vaadin/vaadin-dev apply`; never start the app
   with Maven).
2. Playwright at iOS and Android user agents, 320 / 375 / 390 wide, plus desktop. The embedded browser renders phone
   sizes wrongly.
3. For each entity: list, detail (`?id=`), form (`/form`, `/form/<id>`), the New and Edit buttons, a denied user sees no
   New/Edit, last row clear of the FAB, status pill never wraps onto its own line.
4. Review the phone screenshots like a designer; stop and report when a screen would not be approved.
