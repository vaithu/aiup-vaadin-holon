# App shell defaults: search, notifications, user menu, language switcher, i18n bundles

Every application shell built with this skill set **must** expose four default elements in the
AppBar, and support at least two locales with a working switcher. This is a **mandatory baseline**
for every `AppShellLayout` / `MainLayout`, not an optional nice-to-have.

## Mandatory AppBar elements

| Element | Purpose | Builder entry point |
|---|---|---|
| Global search field | Top-bar search box in the AppBar middle slot | `AppShellLayoutBuilder.search(placeholder, valueListener)` |
| Notifications bell | Badge + dropdown list of recent notifications | `AppShellLayoutBuilder.notifications(badgeCount, items...)` |
| User menu | Avatar showing the signed-in user, with a working **Sign out** action | see "Known library gap" below — build manually |
| Language switcher | Globe icon menu to switch the active locale (at minimum English + one additional locale) | see "Known library gap" below — build manually |

## Known library gap — `.languages(...)` and `.user(...).menu(...)` are inert

`AppShellLayoutConfigurator.languages(String...)` and `.user(Consumer<UserConfig>)` (with
`UserConfig.menu(...).item(String)`) render a globe button / avatar and a `ContextMenu` populated
with the given labels, but **do not attach any click listener** to those menu items in this library
version (`AbstractAppShellLayoutConfigurator` calls `menu::addItem` with the single-`String`-arg
overload only). Do **not** rely on them to perform an action — they are display-only.

**Always build the language switcher and the user/sign-out menu manually** using the
`customizeEnd(Consumer<AppBar>)` escape hatch together with `ButtonBuilder`, `AvatarBuilder` and
`ContextMenuBuilder` (all Holon component builders — no raw Vaadin `ContextMenu` construction
needed):

```java
Components.appShell()
    .navbarBrand("Acme CRM", CustomerListView.class)
    .search(translate("Search...", "shell.search.placeholder"), this::onSearch)
    .notifications(2, translate("New contact added", "shell.notification.newContact"),
                       translate("Invoice overdue", "shell.notification.overdueInvoice"))
    .nav(nav)
    // .languages(...) / .user(...) only render — no click wiring, see gap above
    .customizeEnd(this::addLanguageAndUserMenu)
    .configure(this);

private void addLanguageAndUserMenu(AppBar appBar) {
    Button languageButton = ButtonBuilder.create()
            .icon(VaadinIcon.GLOBE).icon().tertiary()
            .ariaLabel(translate("Language", "shell.language.ariaLabel"))
            .build();
    ContextMenuBuilder.create()
            .openOnClick(true)
            .withItem(Localizable.of("English", "shell.language.english"), e -> switchLocale(Locale.ENGLISH))
            .withItem(Localizable.of("Tamil", "shell.language.tamil"), e -> switchLocale(new Locale("ta")))
            .build(languageButton);
    appBar.addToEnd(languageButton);

    Avatar userAvatar = AvatarBuilder.create(currentUserName()).build();
    ContextMenuBuilder.create()
            .openOnClick(true)
            .withItem(Localizable.of("Sign out", "shell.user.signOut"), e -> signOut())
            .build(userAvatar);
    appBar.addToEnd(userAvatar);
}

// Ask the browser to go to the sign-in screen first, then end the session (see below).
private void signOut() {
    UI.getCurrent().getPage().setLocation("/sign-in");
    sessionSignIn.end();   // SecurityContextLogoutHandler, see "Signing out" below
}

private static void switchLocale(Locale locale) {
    LocalizationContext.require().localize(locale);
    UI.getCurrent().getPage().reload();
}

// The ONLY i18n resolution path — never getTranslation(...). Resolves against the same
// session-bound LocalizationContext that switchLocale(...) mutates, so every label — including
// AppBar chrome built outside a Localizable-aware builder overload — updates on locale switch.
private static String translate(String fallback, String messageCode) {
    return LocalizationContext.translate(Localizable.of(fallback, messageCode), true);
}
```

### Signing out

**Do not send the browser to `/logout` and expect the session to end.** With `VaadinSecurityConfigurer`
there is no logout filter behind that URL: the request is only redirected, and the user stays signed in
(found on the CRM sign-in slice: after "Sign out" the dashboard was still served). End the session
yourself, as Vaadin's own documentation does:

```java
UI.getCurrent().getPage().setLocation("/sign-in");        // a full page request, not ui.navigate(...)
new SecurityContextLogoutHandler().logout(
        VaadinServletRequest.getCurrent().getHttpServletRequest(), null,
        SecurityContextHolder.getContext().getAuthentication());   // invalidates the session
```

Ask for the location first, then end the session. In a holon-saas application also clear the tenant the
session remembered (`SessionCachingTenantResolver.clearCachedTenant(session)`) before invalidating it. Put
this in one component next to the code that signs the user in (the Spring Security wiring that the
holon-saas carve-out allows), and let the shell call it. Sign-in does the mirror image: it saves the
security context to the session and caches the tenant, then the view navigates to the dashboard.

### The routed shell needs Vaadin's `AppLayout`

`AppShellLayout` is a final class and cannot be a `@Route(layout = ...)` layout. A routed shell is a class
that extends `com.vaadin.flow.component.applayout.AppLayout` and is configured with
`Components.appShell()...configure(this)` (the library's "Option B"). It is the one raw Vaadin base class an
application needs; mark it `@PermitAll` (Vaadin refuses a child view whose parent layout has no access
annotation) and say why in its Javadoc.

## Global search wiring

The AppBar search field (`search(placeholder, valueListener)`) *is* correctly wired — the listener
receives the field's value on every change. Route it to the primary listing view with a query
parameter rather than leaving it inert:

```java
private void onSearch(String query) {
    if (query != null && !query.isBlank()) {
        UI.getCurrent().navigate(CustomerListView.class, QueryParameters.simple(Map.of("q", query)));
    }
}
```

The target view reads the parameter via `BeforeEnterObserver` and folds it into the same filter used
by its own `ListingBundle` search box / chips — see `CustomerListView` in `demo/crm-minimal` for the
reference implementation. Do not duplicate filtering logic; combine the AppBar query with whatever
the view's own search box already provides.

## Two-locale localization (English default + one additional language)

1. **English bundle** — the existing `src/main/resources/messages.properties` *is* the English /
   default-fallback bundle (no `_en` suffix needed; `MessageProvider.fromProperties` falls back to
   the no-suffix file for any unmatched locale).
2. **Additional-language bundle** — add a sibling file following `java.util.ResourceBundle` naming:
   `src/main/resources/messages_<language>.properties` (e.g. `messages_ta.properties` for Tamil).
   Mirror **every** key from `messages.properties` — never leave a key untranslated (that key will
   silently render as the English fallback, which is acceptable only if intentional).
3. Non-ASCII bundles **must** be read as UTF-8 — pass `.encoding("UTF-8")` to the
   `MessageProvider.fromProperties(...)` builder (default is ISO-8859-1, which corrupts non-Latin
   scripts).

## Wiring `LocalizationContext` per Vaadin session

`LocalizationContext` is not auto-configured by the Spring Boot starter in this library version.
Wire it explicitly with a single collaborator in a `@Configuration` class. **Do not** register a
Vaadin `I18NProvider` bean (e.g. `LocalizationContextI18NProvider.create(locales)`) alongside it —
that factory builds its own internal `LocalizationContext` instance, separate from the
session-bound one the `LocalizationSessionInitializer` below creates and the language switcher
mutates. With both in play, `getTranslation(...)` call sites resolve against the *wrong* context and
appear frozen when the user switches locale. Use only `Localizable.of(...)` in builder overloads
plus the `translate(fallback, messageCode)` helper above (backed by
`LocalizationContext.translate(...)`) for the rare case a plain `String` is required — never
`getTranslation(...)`.

```java
@Configuration
public class CrmLocalizationConfig {

    public static final Locale TAMIL = Locale.of("ta");

    // Ensures a session-bound LocalizationContext exists before the first view is built.
    @Component
    public static class LocalizationSessionInitializer implements VaadinServiceInitListener {
        @Override
        public void serviceInit(ServiceInitEvent event) {
            event.getSource().addUIInitListener(uiEvent -> VaadinSessionScope.require()
                    .putIfAbsent(LocalizationContext.CONTEXT_KEY,
                            LocalizationContext.builder()
                                    .withMessageProvider(MessageProvider.fromProperties("messages")
                                            .encoding("UTF-8").build())
                                    .withInitialLocale(Locale.ENGLISH)
                                    .build()));
        }
    }
}
```

- `VaadinServiceInitListener` + `@Component` is an accepted Spring-lifecycle exception (Vaadin
  auto-discovers Spring beans of this type) — it is **not** a case where plain Holon `Context` wiring
  applies, since the resource must be created once per `VaadinSession`, not once per application.
- `VaadinSessionScope` (`com.holonplatform.vaadin.flow.VaadinSessionScope`) is a Holon `ContextScope`
  bound to the current `VaadinSession`; it is auto-registered via `ServiceLoader` (see
  `META-INF/services/com.holonplatform.core.ContextScope`) — no manual scope registration needed.
- `LocalizationContext.require().localize(newLocale)` mutates the existing session-bound context
  in place and fires a `LocalizationChangeListener`; because most Holon Vaadin components resolve
  `Localizable` labels once at construction time rather than reactively, follow every `localize(...)`
  call with `UI.getCurrent().getPage().reload()` so the whole view tree re-renders in the new locale.

## Public pages: sign-up, sign-in and the landing page

These rules hold for **every project**, whatever the use case text says about "welcome pages".

| Rule | Detail |
|---|---|
| **Sign-up success** | When the account has been created the sign-up view shows a **success notification on the sign-up page itself** (`Components.notification().text(...).success().open()`) and then **navigates to the sign-in screen** (`Navigator.get().navigateTo("sign-in")`). It does **not** render a separate "account ready" or "welcome" page, and it does **not** sign the user in |
| **Sign-in is its own step** | Signing in always happens at the sign-in screen with the credentials the user just set. A sign-up never creates an authenticated session |
| **Default landing page** | `/` leads to the sign-in screen. The sign-in view is the one public route every project has |
| **Steps stay on one route** | The steps of a sign-up (form, code entry) are states of the one view, never routes of their own |
| **Branding** | The sign-up and sign-in pages show **the application's own name and tagline** (`brandingTitle(...)`, `brandingText(...)`, from message codes `app.name` and `app.tagline`). The library's placeholder text ("TailAdmin …") never ships |
| **Public routes** | Each public route is listed in the tenant filter's ignored paths (`holon.tenant.ignored-paths`), together with the library's stylesheet and service-worker paths (`/*.css`, `/lumo/**`, `/sw.js`, `/sw-runtime-resources-precache.js`), and the stylesheets are permitted in the security chain; otherwise the page renders unstyled and the console shows "Tenant resolution failed" |

If a use case spec still says the user is signed in or shown a welcome page after sign-up, **change the spec**
(use case step and postcondition, the process view, the test case) before implementing, and say so in the report.

## Texts that are not yours

A screen is finished only when it reads fully in every supported language. The strings you write are only
part of what a user sees and hears. Three more kinds of text exist, and none of them is translated unless
you do it.

### 1. The message codes of the library

The Holon / iyen-core components localize their own texts through
`LocalizationProvider.localize("English default", "code")`. The library ships the **English default only**:
if the application bundle has no key for the code, every language shows English. Add every code a screen can
reach to `messages.properties` (value = the English default) **and** to every `messages_<lang>.properties`.
Families seen on list and form screens: `grid_toolbar.*`, `listing_bundle.*`, `listing.*`, `pagination.*`,
`page_size_selector.*`, `filter.*`, `chip_group.*`, `alert_dialog.*`, `dialog.*`, `notification.*`,
`form_footer.*`, `wizard.*`, `sheet.*`, `date_range.*`, `grid.*`, `utils.*`.

List the codes from the library source and diff them against the bundle:

```bash
grep -rhoE '"[^"]+", *"[a-z][a-z0-9_]*(\.[a-zA-Z0-9_]+)+"' --include=*.java core/src/main iyen-core/src/main \
  | sed -E 's/^"(.*)", *"([a-zA-Z0-9_.]+)"$/\2|\1/' | sort -u > /tmp/libkeys.txt      # code|English default
cut -d'|' -f1 /tmp/libkeys.txt | sort -u > /tmp/libcodes
sed 's/=.*//' src/main/resources/messages.properties | sort -u > /tmp/appcodes
comm -23 /tmp/libcodes /tmp/appcodes       # codes the application does not define yet
```

Translate those that the application's screens can reach; leave the codes of components the application does not
use. A code that takes a count or a name is written with `{0}` in the bundle, because the library passes the
value as an argument.

### 2. The built-in texts of Vaadin components

Vaadin builds some texts into its components and gives them no message keys: the "More items" button of
`Breadcrumbs`, the "Toggle child items" of `SideNav`, the overflow button of `MenuBar`, the aria label of the
`DrawerToggle`. They stay English whatever the language unless the component's i18n object is set. The library
does it once, so a view never has to:

| Component | How the library sets it | Message key |
|---|---|---|
| `Breadcrumbs` | `CoreUIUtils.localizeBreadcrumbs(...)` (`Breadcrumbs.BreadcrumbsI18n#setMoreItems`) | `breadcrumbs.more_items` |
| `SideNav` | `CoreUIUtils.localizeSideNav(...)` (`SideNav.SideNavI18n#setToggle`) | `side_nav.toggle` |
| `MenuBar` | `CoreUIUtils.localizeMenuBar(...)` (`MenuBar.MenuBarI18n#setMoreOptions`) | `menu_bar.more_options` |
| `DrawerToggle` | `setAriaLabel(...)` in the app-shell configurator | `shell.drawer_toggle_aria` |

A Vaadin component that has an `*I18n` class and is created by the library gets the same helper **in the
library**, next to the others. A new component that an application creates itself calls the helper, or sets
its i18n from a key; it does not hard-code the text. `AppLayout.AppLayoutI18n` only covers the drawer's own
label, not the toggle, and the "Online" connection status that Vaadin renders for screen readers cannot be
translated from Java (accept it and note it).

### 3. Dates and times

`UI.getLocale()` stays `en_US` in this stack: the application language lives in the `LocalizationContext`.
A formatter built with the UI locale prints "Oct 11, 2026" on a Tamil page. Take the locale from the
context:

```java
Locale locale = LocalizationContext.getCurrent().flatMap(LocalizationContext::getLocale).orElseGet(Locale::getDefault);
DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT).withLocale(locale).withZone(zone);
```

### Two layers must not drift

- A column header or a field label comes from `@Caption(value, messageCode)` on the bean, reached through the
  `<Entity>Model` constants (`columns(Model.NAME.getName(), ...)` with `autoCreateColumns(true)`); the view only
  attaches renderers. A second `setHeader(text(...))` is a second source of truth.
- The English fallback in code equals the value in `messages.properties`. When they differ the file is the
  truth: change the code.
- After editing `messages*.properties` run `vaadin-dev apply`; `restart` alone does not copy changed resources
  into `target/classes`. After `mvn install` of a library read its whole output; a filtered build that prints
  nothing can still have failed, and the application then runs the old jar.

### Prove it

Open the screen in each language and list every text, tooltip and aria label without the script of that language
(Tamil shown). What remains must be only brand names and data.

```js
const texts = new Set();
const walk = (root) => {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while (n = tw.nextNode()) { const t = n.textContent.trim();
    if (t && /[A-Za-z]{2,}/.test(t) && !/[஀-௿]/.test(t)) texts.add(t); }
  root.querySelectorAll('*').forEach(e => {
    ['title', 'aria-label', 'placeholder'].forEach(a => { const v = e.getAttribute && e.getAttribute(a);
      if (v && /[A-Za-z]{2,}/.test(v) && !/[஀-௿]/.test(v)) texts.add(a + ': ' + v); });
    if (e.shadowRoot) walk(e.shadowRoot); });
};
walk(document.body); [...texts];
```

Also check that both bundles have the same key set:

```bash
grep -oE '^[A-Za-z0-9_.]+=' messages.properties | sort -u > /tmp/en.keys
grep -oE '^[A-Za-z0-9_.]+=' messages_ta.properties | sort -u > /tmp/ta.keys
comm -3 /tmp/en.keys /tmp/ta.keys           # must print nothing
```

## Pre-emit checklist additions

- [ ] Every library message code a screen can reach has a key in `messages.properties` and in every `messages_<lang>.properties` (see "Texts that are not yours")
- [ ] The built-in texts of Vaadin components (breadcrumbs, side nav, menu bar, drawer toggle) are set from message keys by the library helpers, not left to Vaadin's English defaults
- [ ] Dates and times use the locale of `LocalizationContext`, not `UI.getLocale()`
- [ ] The screen was opened in every supported language and the untranslated-text script printed only brand names and data
- [ ] AppBar has a working search field (`search(placeholder, listener)`, listener wired to a real view/filter — not left as a no-op)
- [ ] AppBar has a notifications bell (`notifications(badgeCount, items...)`)
- [ ] AppBar has a user avatar with a **working** Sign out action, built via `customizeEnd(...)` + `AvatarBuilder` + `ContextMenuBuilder` — not the inert `.user(...).menu(...)` alone
- [ ] AppBar has a language switcher (globe icon) with **working** click handlers, built via `customizeEnd(...)` + `ButtonBuilder` + `ContextMenuBuilder` — not the inert `.languages(...)` alone
- [ ] At least two message bundles exist: `messages.properties` (English default) + `messages_<lang>.properties` for every additional supported language, with identical key sets
- [ ] Non-ASCII bundles are loaded with `.encoding("UTF-8")`
- [ ] No Vaadin `I18NProvider` bean is registered and no `getTranslation(...)` call sites exist — every label uses `Localizable.of(...)` (builder overload) or the `translate(fallback, messageCode)` helper backed by `LocalizationContext.translate(...)`
- [ ] A `VaadinServiceInitListener` ensures a session-bound `LocalizationContext` exists before any view is constructed
- [ ] Locale switch calls `LocalizationContext.require().localize(locale)` followed by a full page reload
- [ ] **Sign-up success**: a success `Notification` on the sign-up page, then navigation to the sign-in screen; no "account ready" page and no automatic sign-in
- [ ] `/` leads to the sign-in screen; the sign-up and sign-in pages show the application's name and tagline, not the library placeholder
- [ ] Public routes, `/*.css`, `/lumo/**`, `/sw.js` and `/sw-runtime-resources-precache.js` are in `holon.tenant.ignored-paths`; `/*.css` is permitted in the security chain
