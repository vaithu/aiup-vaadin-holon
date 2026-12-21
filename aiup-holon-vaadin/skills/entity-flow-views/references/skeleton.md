# Skeleton of the three views

Copy the shape, replace `<E>` (entity), `<e>` (lowercase plural resource), `<title>` (title property),
`<status>` (status property). Nothing else in the structure changes. Checked against the framework on 2026-12-18
(`iyen-core` working tree): views override `define()` (form: `defineShared()`), the service is a field.

## Imports (all three views)

```java
// list
import com.iyensoft.vaadin.flow.components.{AccessPolicy, Components, IconBadge, Responsive};
import com.iyensoft.vaadin.flow.components.builders.{DesktopListPresentation, EntityListBuilder, PhoneListPresentation};
import com.iyensoft.vaadin.flow.components.utils.UIUtils;
import com.iyensoft.vaadin.flow.internal.components.entity.EntityListView;
import com.vaadin.flow.component.breadcrumbs.BreadcrumbsItem;
// detail adds: HeroStrip, TimelineStepper(+AuditEntry, Severity), EntityDetailBuilder(.MasterRow), EntityDetailView
// form:        EntityFormDefinition, EntityFormView
// Copy the exact import lines from demo/.../ui/views/VehicleListView.java (list) and VehicleDetailView.java; the
// package of Highlight.AccentColor, MediaRow, MediaMetric, MediaPresentation, Font, Alert is the one Vehicle imports.
```

## List

```java
@PageTitle("<E>s")
@Route(value = "<e>", layout = DemoMainLayout.class)
public final class <E>ListView extends EntityListView<<E>> {

    /** One status-to-colour declaration for pill, badge and tag. The neutral status has no entry on purpose. */
    static final Map<String, AccentColor> STATUS_TONES = Map.of(<E>.STATUS_X, AccentColor.INFO, <E>.STATUS_Y, AccentColor.ERROR);
    static final String PERM_UPDATE = AccessPolicy.key("<e>", AccessPolicy.UPDATE);

    private final <E>Service service;
    public <E>ListView(<E>Service service) { this.service = service; }

    @Override
    protected EntityListBuilder<<E>> define() {
        return Components.entityList(<E>.class)
                .rows(service::fetch).count(service::count).positionOf(service::positionOf)
                .route(<E>ListView.class).detail(<E>DetailView.class)
                .title("<E>s")
                .header(total -> Components.materialHeader()
                        .breadcrumb(new BreadcrumbsItem("<Module>", IndexView.class), new BreadcrumbsItem("<E>s"))
                        .headline("<E>s", new Span(total + " total"))
                        .subtitle(new Span(summary(service)))          // "<n> active · <n> on leave · ..."
                        .build())
                .chips("All", null)
                .chips(<E>.STATUS_X, <E>Service.STATUS.eq(<E>.STATUS_X))   // one per status, same order as the tones
                .on(DesktopListPresentation.<<E>>builder()
                        .stats(() -> stats(service))                    // KPI cards, see SKILL.md
                        .columns("<title>", "<k1>", "<k2>", "<status>")  // 4 columns, status last
                        .build())
                .searchPrompt("Search <e>")                              // <= 15 characters
                .on(PhoneListPresentation.<<E>>builder()
                        .mediaRows(x -> MediaRow.avatar(UIUtils.initials(x.get<Title>()), x.get<Title>(), x.get<Sub>(),
                                x.getStatus(), STATUS_TONES.get(x.getStatus()),
                                List.of(new MediaMetric("<M1>", ...), new MediaMetric("<M2>", ...))),   // two metrics
                                MediaPresentation.THUMBNAIL)
                        .sortOption("<S1>", <E>Service.<P1>.asc())
                        .sortOption("<S2>", <E>Service.<P2>.asc())
                        .build())
                .resultLabel("<e>")
                .layout(l -> l.title().stats().search().filters().caption().rows())   // stats() is required for KPI cards
                .idOf(<E>::getId)
                .statusTones(<E>::getStatus, STATUS_TONES)
                .bulkAction(VaadinIcon.<ICON>, "<Verb>", x -> <only where it applies>,
                        rows -> rows.forEach(x -> { x.setStatus(...); service.save(x); }))
                .requires(PERM_UPDATE)
                .create("New <entity>", new <E>FormView(service).defineShared());
    }
}
```

`summary(service)` and `stats(service)` are private static helpers in the list view (grouped counts from the service).
`tile(...)` is a private static helper building `Components.highlight(label, value)` with
`.valueFontSize(Font.Size.XXLARGE).valueFirst().accentColor(..).details(new Span(share)).suffix(IconBadge.builder(icon.create(), Alert.Variant.X).build()).ariaLabel(..).build()`;
the first tile is the total (`AccentColor.PURPLE`, `VaadinIcon.USERS`-like icon), then one per status with the
status's colour: neutral status GREEN + CHECK_CIRCLE, on-leave-like INFO + CLOCK, bad status WARNING + BAN.
Detail text: total = "registered", others = "<n>% of <e>" (`Math.round(100.0 * part / total)`; "0% of <e>" when total is 0).

## Detail

```java
@PageTitle("<E>")
@Route(value = "<e>-detail", layout = DemoMainLayout.class)
public final class <E>DetailView extends EntityDetailView<<E>> {

    private final <E>Service service;
    public <E>DetailView(<E>Service service) { this.service = service; }

    @Override
    protected EntityDetailBuilder<<E>> define() {
        return Components.entityDetail(new <E>ListView(service).define())
                .entityLookup(id -> service.findById(Long.parseLong(id)))
                .initialEntity(service::findFirst)
                .masterHeading("<E>s")
                .masterRowContent(x -> new MasterRow(x.get<Title>(), x.get<Sub>(), null, null, x.getStatus(),
                        <E>ListView.STATUS_TONES.get(x.getStatus())))
                .breadcrumbPrefix(new BreadcrumbsItem("<Module>", IndexView.class),
                        new BreadcrumbsItem("<E>s", <E>ListView.class))
                .header(x -> Components.materialHeader()
                        .media(Components.avatar(x.get<Title>()).build())
                        .headline(x.get<Title>())
                        .subtitle(new Span(<sub line: identifier · one fact>))
                        .tags(Components.statusBadge(x.getStatus(), <E>ListView.STATUS_TONES.get(x.getStatus())))
                        .build())
                .heroStrip(<E>DetailView::hero)
                .panel("<E>", x -> Components.keyValueList().asFields().addItem("Name", display(x.getName())).addItem("Status", display(x.getStatus())))
                .panel("Contact", x -> Components.keyValueList().asFields().addItem("Phone", ...).addItem("Email", ...))
                .overviewTabLabel("Overview")
                .tab("<Category 1>", <E>DetailView::<category1>)   // keyValueList of that category's fields
                .tab("<Category 2>", <E>DetailView::<category2>)
                .tab("Activity", <E>DetailView::activity)           // always last
                .editFormDefinition(new <E>FormView(service).defineShared());
    }
    // hero(x): Components.heroStrip().variant(HeroStrip.Variant.DARK).fullWidth().cells(List.of(4 x
    //          new HeroStrip.Cell(label, value, null, false, HeroStrip.ValueVariant.DEFAULT))).build()
    //          = status, one key fact, then the two most important dates (UIUtils.formatDate).
    // activity(x): TimelineStepper.builder().items(entries).hasMore(false).width("100%").build() (see SKILL.md)
    // display(Object): value == null ? "—" : String.valueOf(value)
}
```

Every bean field is shown in exactly one panel or tab (hero and header may repeat a field): Overview = identity and
contact, one tab per other category, Activity last.

Nothing sits bare in a tab: a `keyValueList`, a `ListingBundle` or lazy table, and the Activity timeline are each
wrapped in a panel, because a tab may hold several components. The block's actions (Edit, Add) sit in the panel header,
never under the content. A tab helper returns panel(s), not a bare component.

## Form

```java
@PageTitle("<E>")
@Route(value = "<e>/form/:id?", layout = DemoMainLayout.class)
public final class <E>FormView extends EntityFormView<<E>> {

    private final <E>Service service;
    public <E>FormView(<E>Service service) { this.service = service; }

    @Override
    protected EntityFormDefinition<<E>> defineShared() {
        return EntityFormDefinition.of(<E>.class, <E>::new, form -> form
                        .entityLabel("<entity>")
                        .returnToList("<E>s", <E>ListView.class)
                        .initialValues(x -> x.setHireDate(LocalDate.now()))      // only when a date defaults to today
                        .formStep("<Step 1>", "<one-line purpose>", s -> s.fields("a", "b").choices("status", List.of(...)))
                        .formStep("<Step 2>", "<one-line purpose>", s -> s.fields("c", "d").choices("klass", List.of(...))))
                .resource("<e>")
                .load(id -> service.findById(Long.parseLong(id)))
                .pages(<E>FormView.class, <E>FormView.class)
                .save(x -> { service.save(x); return null; });
    }
}
```

Step 1 = identity and status, step 2 = the rest. Free-text and notes last in the last step.
