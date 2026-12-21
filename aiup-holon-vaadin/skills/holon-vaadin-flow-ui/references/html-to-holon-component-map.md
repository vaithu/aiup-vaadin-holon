# HTML Mockup → Holon Component Map (master)

> **This is the single master map.** It replaces the two older copies (`holon-vaadin-flow-ui` and
> `implement-master-detail`). Read it **before** writing view code for any screen built from an HTML mockup.
>
> **Verified against** `holon-vaadin-flow` (module `iyen-core`, commit `95cd8986`, 2026-12-19): method names below
> were read from `Components` and the `*Configurator` interfaces. Rows marked *(carry-over)* were kept from the older
> maps and **not** re-checked; confirm them with the JavaDocs MCP or the source before relying on them. If code and the
> framework's `docs/ui-patterns` disagree, **the code wins** (the docs still show renamed names such as `detailPanel`,
> `detailTab`, `entityHeader`).

## 1. Decide first: declared screens, not hand-built ones

A mockup list/detail/form pair is **declared** with the iyen-core screen builders; it is not assembled from
`MasterDetailLayout`, `EntityFormPanel` and a tab sheet. Use the `entity-flow-views` skill for the flow itself; this map
tells you which component fills each region.

| Mockup | View class (one responsive class, never a `*Mobile*` twin) | Declared with |
|---|---|---|
| `*-list.html` + `*-list.mobile.html` | `<E>ListView extends EntityListView`, override `define()` | `EntityListConfigurator` |
| `*-detail.html` + `*-detail.mobile.html` | `<E>DetailView extends EntityDetailView`, override `define()` | `EntityDetailConfigurator` |
| `*-new.html` + `*-new.mobile.html` | `<E>FormView extends EntityFormView`, override `defineShared()` | `EntityFormConfigurator` (`formStep`) |

Entry points also exist as `Components.entityList(T.class)`, `Components.entityDetail(list|T.class)`,
`Components.entityForm(T.class, factory)`. Three mockup pairs → three views; six is wrong.

## 2. Rules that apply to every screen

1. **Nothing sits bare in a tab.** A tab body is one or more `panel`s, never a component directly (`KeyValueList`,
   `ListingBundle`, `TimelineStepper` all go in a panel): a tab may hold several components.
2. **Panel actions go in the panel header**, never under the content. On the detail builder:
   `.panel("Title", x -> content, (x, p) -> p.actions(editButton))` (`DetailPanelConfigurator.actions(Component...)`);
   on a free-standing panel: `Components.panel().header(...)` / `header()` builder.
3. **Key/value blocks** are `Components.keyValueList().asFields()` (also `.asSummary()`, `.asDense()`), always in a panel.
4. **Categorical fields** are `Long` FKs to lookup tables, edited with `Input.singleSelect(Long.class)`.
5. **No raw status strings** in cells: `Components.statusBadge(label, variant)` for status, `Tag` for tier/category;
   the list builder's `statusTones(...)` keeps one tone per status.
6. **Every listing** has an empty and a no-results state; fetch callbacks page (`rows`/`count`), never `findAll()`.
7. **HeroStrip** is the hero of every entity detail (`heroStrip(x -> ...)`); no hand-rolled gradient `Div`.
8. **Multi-section create forms** use `formStep(title, subtitle, ...)` on the form builder (it provides the step
   scaffold, progress and sticky bar); do not assemble a tab sheet or a manual `StickyActionBar`.
9. **Do not build separate desktop and mobile views**; the builders switch presentation (`DesktopListPresentation`,
   `PhoneListPresentation`, `DesktopDetailPresentation`, `PhoneDetailPresentation`).
10. Visible strings are plain `String`s or `Localizable`, per the project's I18N rule in `holon-vaadin-flow-ui`.

## 3. Shell & navigation

| HTML pattern | Component | API |
|---|---|---|
| Top app bar (brand, search, bell, user) | `AppShellLayout` *(carry-over)* | `AppShellLayoutBuilder.create()` … `.configure(this)` |
| Side rail / nav | `SideNavBuilder` / `AppSideNav` | `Components.sideNav()`, `Components.appSideNav(SideNavModel)` |
| Breadcrumb | `Breadcrumbs` | `Components.breadcrumb().item(...).build()`; on detail: `breadcrumbPrefix(...)` |
| Mobile top bar / bottom tabs | `MaterialAppBar`, `BottomTabBar` | `Components.materialAppBar()`, `Components.bottomTabBar()` |
| Floating action button | `Fab`, `FabMenu` | `Components.fab...`; on a list use `create("New", FormView.class)` (framework adds the FAB) |

## 4. List (`EntityListConfigurator`)

| HTML region | Component | API |
|---|---|---|
| Page title, search box | list builder | `title("Customers")`, `searchPrompt("Search")` (≤ ~15 chars so it fits 320 px) |
| KPI stat row | `Kpis` / `Highlight` | `kpi(name, Supplier<?>)`; or `Components.highlight(heading, value).build()` |
| Filter chips (`All 342`, `T1 28`) | chips | `chips(label, QueryFilter)` on the builder; free-standing: `Components.chipGroup()` |
| Data table | rows + count | `rows(...)`, `count(...)`, `defaultSort(path, dir)`, `idOf(...)`, `listing(b -> ...)` to tweak the `ListingBundle` |
| Status pill / tone | `StatusBadge` | `statusTones(x -> status, Map<String, AccentColor>)` |
| Primary "New" button | create action | `create("New customer", FormView.class)` or `onCreate(label, Runnable)` |
| Row / bulk actions | row actions | `rowAction`, `destructiveRowAction`, `bulkAction`, `destructiveBulkAction` |
| Master row (list inside detail) | `masterRow` | `masterRow(x -> EntityDetailBuilder.MasterRow)` |
| Role gate | permission | `requires(permission)`, `accessRequires(permission, detail)` |
| Phone card row | mobile grid column | `Components.mobileGridColumn()` / `mobileGridColumnLit()`; at most two `MediaMetric`s per row |
| Free-standing table | `ListingBundle` | `Components.listing(T.class).columns(...)…` or `Components.listing(PropertySet)` |

## 5. Detail (`EntityDetailConfigurator`)

| HTML region | Component | API |
|---|---|---|
| Header (avatar, name, subtitle, status) | `MaterialHeader` | `header(x -> Components.materialHeader().media(...).headline(...).subtitle(...).tags(...).build())` |
| Dark 4–5 cell strip | `HeroStrip` | `heroStrip(x -> Components.heroStrip().variant(HeroStrip.Variant.DARK).fullWidth().cells(List.of(new HeroStrip.Cell(...))).build())`; sections `header(...)`, `cell(...)`, `tag(text, TagVariant)` |
| Master list on the left | master list | `masterHeading`, `masterList(l -> ...)`, `masterRowContent(...)`, `collapsibleMaster()`, `detailOnly()` |
| Account/terms card | panel + `KeyValueList` | `panel("Account & terms", x -> Components.keyValueList().asFields().addItem(...), (x, p) -> p.actions(editBtn))` |
| Tab bar | tabs | `overviewTabLabel("Overview")`, `tab("Orders", x -> panelOf(...))`, `tab(label, visibleFor, content)`; free-standing: `Components.lazyTabs()` |
| Child rows (orders, invoices, files) | `ListingBundle` inside a panel inside a tab | `Components.listing(T.class)…`, row actions via the listing builder |
| Activity | `TimelineStepper` in a panel | `Components.timelineStepper().items(entries).pageSize(6).hasMore(false).onLoadMore(...)`; **Activity tab is always last** |
| Actions (Re-send, Export, Delete) | detail actions | `action(label, icon, handler)`, `action(ActionType, label, icon, tone, handler)` |
| AR aging bar | `ArAgingBar` | `Components.arAgingBar()` with `segment(key, value, percent, Variant)`, `leftStat`, `centerStat`, `rightStat` |
| Totals card | `TotalsCard` | `TotalsCardBuilder` / `Components.totalsCard…` *(carry-over)* |
| Edit | form | `editFormDefinition(new <E>FormView(service).defineShared())`, `editFormMode(...)` |
| Back link / lookup | navigation | `backLinkLabel`, `backAction`, `entityLookup(id -> Optional<T>)`, `initialEntity(...)` |
| Fully custom body | escape hatch | `detailBody(x -> Component)`, `coverMedia`, `detailFooter`, `detailLayout(...)` — only when the panels/tabs cannot express it |

## 6. Create / edit form (`EntityFormConfigurator`)

| HTML region | Component | API |
|---|---|---|
| Multi-step scaffold (title, draft badge, sticky bar) | form builder | `formStep(title, subtitle, s -> ...)`, `stepProgressLabel(...)`, `entityLabel(...)`, `entityNameProperty(...)` |
| Fields per step | inputs bound by the step | `Input.*` through the step config; lookups as `Input.singleSelect(Long.class)` |
| Defaults / edit | | `initialValues(b -> ...)`, `entityToEdit(bean)` |
| Save / after save | | `saveEntity(saver)`, `navigateToDetail(DetailView.class, x -> id)`, `returnToList(list)` / `returnToList(title, ListView.class)` |
| Free-standing wizard pieces | `EntityCreationForm`, `FormStepCard`, `StickyActionBar`, `LivePreviewCard`, `ChecklistPanel` | `Components.entityCreationForm()`, `.formStepCard()`, `.stickyActionBar()`, `.livePreviewCard(String)`, `.checklistPanel()` — only outside `EntityFormView` |
| Step indicator | `FlowStepper` | `Components.stepper()` |
| Tier pill selector | `ButtonGroup` | `Components.buttonGroup()…` |
| Toggle switch | `Input.switch_()` | `Input.switch_().label("Active").build()`; not `Input.boolean_()` + `styleName("switch")` |

## 7. Sheets, dialogs, feedback

| HTML pattern | Component | API |
|---|---|---|
| Bottom/side sheet (mobile detail, quick form) | `Sheet` | `Components.sheet(Sheet.Side.BOTTOM).title("…").content(c).fullscreenOnMobile(true).build()`; stacked: `Components.sheetStack(side)` |
| Confirm / destructive | `AlertDialog` | `Components.alertDialog()…` (title, variant, confirm/cancel) |
| Inline alert | `Alert` | `Components.alert(Alert.Variant.WARNING)` |
| Empty state | `Empty` | `Components.empty()` |
| Toast | `Notification` | `Components.notification().text("Saved").success().open()` (`.error()` for failures); `NotificationUtil` no longer exists |
| Avatar | `Avatar` | `Components.avatar(name)` / `avatar(name, imageUrl)` |

## 8. Authentication pages

Use the framework's page components; never hand-build a login form from raw inputs. They are **presentation only**:
they perform no authentication, they raise events, and you wire the events to **Holon Auth** (`AuthContext`
`authenticate(...)` / `Realm`, per `security-patterns.md`; Spring Security only under the `holon-saas` carve-out).
Show server-side failures with `page.setErrorMessage(...)` (reset page also has `successMessage`). Common to all:
`heading`, `subtitle`, `branding(boolean)`, `brandingLogo`, `brandingTitle`, `brandingText`, `errorMessage`.

| Mockup screen | Factory | Events (listener → payload) | Specific options |
|---|---|---|---|
| Sign in | `Components.signInPage()` | `withSignInListener` → `getEmail()`, `getPassword()`, `isKeepLoggedIn()`; `withForgotPasswordListener`, `withSignUpListener`, `withSocialSignInListener` → `getProvider()`, `withLanguageListener` | `forgotPassword(bool)`, `signUp(bool)`, `socialLogin(bool)`, `keepLoggedIn(bool)`, `languages(...)`, `selectedLanguage(code)`, `brandingContent(Component)`, `styleName("iyen-signin--boxed")` |
| Sign up | `Components.signUpPage()` | `withSignUpListener`, `withSignInListener`, `withSocialSignUpListener`, `withLanguageListener` | `field(name, Input<?>)` for extra fields, `terms(bool)`, `termsLinks(termsUrl, privacyUrl)`, `termsContent(Component)`, `signIn(bool)`, `socialLogin(bool)`, `languages(...)` |
| Forgot password | `Components.forgotPasswordPage()` | `withResetPasswordListener` → `getEmail()`, `withBackToSignInListener` | `signIn(bool)` |
| Reset password | `Components.resetPasswordPage()` | `withPasswordResetListener` → `getPassword()`, `withBackToSignInListener` | `successMessage(String)`, `signIn(bool)` |
| Two-step verification | `Components.twoStepVerificationPage()` (uses `Components.inputOTP()`) | `withVerifyCodeListener` → `getCode()`, `withResendCodeListener` | `codeLabel(String)`, `resend(bool)`; `getCodeLength()`, `getCodeField()` |
| 404 / not found | `Components.notFoundPage()` | `withBackToHomeListener` | `errorCode`, `eyebrow`, `message`, `buttonText`, `homeTarget(Class\|route)`, `illustration(Component)`, `footer(bool)`, `footerText` |

Every factory also has an overload that configures an existing page instance. Auth pages are routes **outside** the
authenticated app shell (no `@Authenticate`), reached by `UI.getCurrent().navigate(...)` from the listeners. Confirm
that the e-mail field is the Holon login identifier before mapping `getEmail()` to the username.
Reference usage: `demo/.../ui/views/SignInPageDemoView.java` in `holon-vaadin-flow`.

## 9. Where things live

All components above are in `com.iyensoft.vaadin.flow.components` (module `iyen-core`): `Components` (factory),
`builders/*Builder` + `*Configurator`, and the widgets (`HeroStrip`, `KeyValueList`, `Panel`, `Sheet`, `StatusBadge`,
`Tag`, `TimelineStepper`, `ArAgingBar`, `ListingBundle`, …). The view base classes `EntityListView`,
`EntityDetailView`, `EntityFormView` are in `com.iyensoft.vaadin.flow.internal.components.entity`. Core Holon
(`Input`, `Datastore`, `BeanPropertySet`) stays `com.holonplatform.*`.
