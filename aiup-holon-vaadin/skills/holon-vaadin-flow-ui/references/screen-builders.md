# Screen builders — the default way to declare a screen

Source of truth: the library's own `AGENTS.md` and `docs/ui-patterns/{README,list,detail,form,lines}.md` in the
`holon-vaadin-flow` repository, and its working screens (`Quotations*`, `Rfq*`, `Customers*` in the demo module).
This file is a distilled copy for generated projects. **When it and the library's docs disagree, the library wins;
say so in the report.** Do not use API the library marks "not yet".

A screen is **declared**, never assembled. The builders produce the desktop table and the phone list/detail/form
from one declaration. Never write a phone-only tree, never `VerticalLayout`/`Div` assembly, never `allRowsVisible`.

| Screen | Builder (always via `Components`) | Route class | Pattern in the library |
|---|---|---|---|
| browse, search, filter many records | `Components.entityList(Type.class)` + `.rows(...)`, `.count(...)`, `.positionOf(...)` | `EntityListView<T>` | `list.md` |
| one record, its facts and actions | `Components.entityDetail(listBuilder)` (or `entityDetail(Type.class)`) | `EntityDetailView<T>` | `detail.md` |
| create and edit a record | `Components.entityForm(Type.class, Type::new)` (shared definition via `defineShared()`) | `EntityFormView<T>` | `form.md` |
| document lines, week grid | `s.lines(...)`, `s.weekGrid(...)` in a form step | | `lines.md`, `week-grid.md` |
| report listing with section/total rows | `Components.listing(...)` with `rowVariants`, `summaryFooter` | | `README.md` |
| threshold / budget rows | `Components.thresholdListing()` | | `list.md` |

Each route class is `final`, carries `@Route(..., layout = MainLayout.class)`, takes its service by constructor and
declares its screen by overriding `define()` (list, detail) or `defineShared()` (form); there is no static
`definition(service)` any more. The detail reuses the list for its master pane
(`Components.entityDetail(new <E>ListView(service).define())`); the form names its list. Navigation is by real routes
(`.route(ListView.class)`, `.detail(DetailView.class)`, `.create(label, FormView.class)` or the form definition).

## Data source — always lazy

The list is bound with three method references, `.rows(service::fetch).count(service::count).positionOf(service::positionOf)`
(`EntityListBuilder.Rows<T>` and `Locator<T>` in `iyen-core`); the service matches these signatures:

```java
Stream<T> fetch(int offset, int limit, String text, QueryFilter filter, QuerySort sort);
long count(QueryFilter filter);
Integer positionOf(T item, String text, QueryFilter filter, QuerySort sort); // one indexed COUNT, null = unknown
```

- The service is a **standalone Spring service over `BeanDatastoreHelper`** (`<feature>.service`, built by
  `/holon-persistence`); there is no `EntityService` base class in the library any more (`iyen-spring`'s
  `EntityService<T>` was removed), so do not extend or import one. `fetch` pages with `restrict(limit, offset)`, orders
  by `sort` (a default sort when null) **made total by the id** so paging and `positionOf` agree, and combines the
  search text with `filter`. It also offers `findById`, `findFirst` (initial detail item) and `save`. Never load all rows.
- Reads of the list header, KPI cards and summaries use a bounded `count(filter)` query (or grouped counts), never a row total.

## Screen elements a list declares

| Part | API |
|---|---|
| title (navigation label) | `.title("Customers")` — metadata, not visible content |
| header | `.header(total -> Components.materialHeader().breadcrumb(...).headline(...).subtitle(...).build())` — fresh `MaterialHeader` per render |
| filter chips with counts | `.chips("All", null)`, `.chips("Active", STATUS.eq("Active"))` |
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

`Components.entityDetail(new <E>ListView(service).define())` with `.entityLookup(id -> service.findById(...))`,
`.initialEntity(service::findFirst)`, `.masterHeading(...)`, `.masterRowContent(...)`, `.breadcrumbPrefix(...)`,
`.header(item -> MaterialHeader...)`, `.heroStrip(item -> Components.heroStrip()...)`,
`.panel(title, item -> content[, (item, p) -> p.actions(button)])`, `.overviewTabLabel("Overview")`,
`.tab("Activity", item -> component)` (declare **at least one tab**, otherwise there is no tab bar and no Overview),
`.action(label, icon, handler)` / `.action(ActionType, label, icon, [tone,] handler)`, `.coverMedia(...)`,
`.detailFooter(...)`, `.editFormDefinition(new <E>FormView(service).defineShared())`. These names are the ones in
`EntityDetailConfigurator` (the older `.lookup/.initial/.hero/.overviewTab/.cover/.footer/.editForm` no longer exist).
**Nothing sits bare in a tab:** a tab body is one or more panels (a `KeyValueList`, a listing or the timeline each in a
`panel`), and a panel's actions go in its header via `(item, p) -> p.actions(...)`, never under the content.
The phone `.tile(...)`, `.primaryAction/.iconAction`, `.menuAction` and `.decision(...)` names are carried over and
not re-checked against `EntityDetailConfigurator`.
Tabs mount only the selected content; keep persistent state in the entity or service. Visibility overloads
(`visibleFor`) are presentation only: the service still enforces authorisation.

Totals: `TotalsCard` (no `Components` factory) with `addRow(label, value, TotalsRow.Variant.*)`, inside a `.panel(...)`.

## Form (create and edit in one class)

```java
EntityFormDefinition.of(Customer.class, Customer::new, form -> form
        .label("customer")
        .list(new CustomerListView(service).define())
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
// once, at startup (shared package). holon-saas: the tenant permission engine.
@Bean ApplicationRunner accessWiring(TenantPermissionService permissions) {
    return args -> AccessPolicy.use(permissions::currentUserHasPermission);
}
```

A project without holon-saas asks Holon `AuthContext.isPermitted(permission)` instead. Keep `@Authenticate` /
`@RolesAllowed` on every route class. The UI only mirrors the policy; **the service must enforce it on `save`**
(there is no base class doing it for you, and the `EntityService.useCacheScope` tenant cache scope no longer exists:
if the service caches counts, key the cache by tenant so one tenant never sees another's counts).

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
