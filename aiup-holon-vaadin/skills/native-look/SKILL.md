---
name: native-look
description: >
  Makes the mobile and touch views of one or more use cases look like native iOS and Android apps
  (type, spacing, shape, colour, bars) by fixing framework CSS, never view by view. Takes use case
  IDs: `/native-look UC-S-001 UC-S-002`, or no ID to cover every implemented use case. Use when the
  user says "native look for UC-XXX", "mobile looks wrong", "wobble", "doesn't look like a native app",
  "check the mobile screens", or after /use-case-implement, /implement-master-detail or /implement-from-html
  produced a view that must be verified at phone width.
---

# Native Look

Usage: `/native-look UC-XXX [UC-YYY ...]`. With no ID, run it for every use case that has an
implemented view. Desktop is never changed by this skill.

## Prerequisites

1. `docs/use_cases/UC-XXX-*.md` exists for every requested ID, and the use case is implemented
   (a view class exists for it). If not: "UC-XXX has no implemented view — run `/use-case-implement UC-XXX` first."
2. The app (or the `holon-vaadin-flow` framework it uses) ships `native-look.css` and
   `MobileNative.install(...)`. Check: `find . -name native-look.css -o -name MobileNative.java`.
   If missing, **stop** and tell the user to apply the framework mobile-native patch first.
3. Read [`../../rules/native-look.md`](../../rules/native-look.md) and
   [`references/SPEC.md`](references/SPEC.md). `references/reference/` holds the approved mockups.
4. Playwright and a Chromium must be runnable (`npm i -D playwright`) and the app must be running.
   Take the URL and test login from the request or `application-demo` config. If there is none,
   run the checks that need no login and list the rest in `NOTES.md`.

## Rules

- Work only at phone and touch widths (`@media (max-width: 767px), (pointer: coarse)` in CSS, and the
  framework's mobile slots and `ViewMode`/`ResponsiveDiv` in Java). Prefer CSS; compose a different
  mobile view only where Step 2 says so.
- **Desktop is out of scope.** Do not edit desktop CSS, desktop mockups, or anything that changes
  how the view renders above 767px on a mouse device. Check at 1280px that it is unchanged.
- Fix framework CSS (`native-look.css`) with tokens and selectors. Never patch a single view with CSS.
  Compose a mobile view in Java only under Step 2, and record why in `NOTES.md`.
- Do not ask questions mid-run about taste: take the most reasonable option and record it in `NOTES.md`.
  **Do ask** where the project's `CLAUDE.md` says to ask first (a new library component, CSS class, file, route
  or screen-map change, a change to a spec or an entity), and wait for the answer. A project rule to ask beats this
  skill's "do not ask".
- **Restyling is not the result.** A phone screen that is the desktop page with a native font, narrower and with
  smaller controls fails the skill. If the screen has the desktop header, breadcrumb, figure cards, chip row and
  card table in the same order, go to Step 2.
- Commit to a branch. Never push.

## Step 1: Resolve each UC to screens and references

For every requested UC:

1. Read the UC spec. Each screen in the Main Success Scenario and Alternative Flows is a screen to
   check (list, detail, form, dialog, error states).
2. Find the view classes: search `src/main/java` for `@Route` classes named in the UC, the test
   `@UseCase(id = "UC-XXX")` annotations, or the entity name. Record the routes.
3. Find the mockups the project already has for that UC: `mockups/<area>/**/` and
   `docs/` (see `/implement-from-html`). Use them like this:

| What exists | What to do |
|---|---|
| `*.mobile.html` mockup for the screen | It defines **content and layout**. The native look (type, spacing, shape, bars) still comes from `SPEC.md`; where they disagree on look, the spec wins, on layout the mockup wins. |
| Only a desktop mockup | Use it for **content and fields only**, never for layout. Design the mobile screen from the matching pattern in `SPEC.md`, then save it as `mockups/<area>/crm-mockup-mobile/<name>.mobile.html` so later `/implement-from-html` runs share it. Never edit the desktop file. |
| No mockup at all | Take the content from the UC spec and entity model (which fields, actions and states the user needs), and the layout from the matching pattern in `SPEC.md` (list, detail, form, settings, feed, sign-in, dashboard). |

**Never shrink the desktop layout onto a phone.** A desktop table, two-pane master/detail, inline
editing or hover action is not a mobile design. Decide what the phone user needs first (their main
action and the three facts they look up), then use the native pattern. The result must look like the
screens in `references/reference/`, not like a narrow desktop page.

4. **Mockup gate.** For a screen that needs a composed phone view (Step 2), write the phone mockup first
   (`mockups/<area>/crm-mockup-mobile/<nn>-<area>/<name>.mobile.html`, copying the `.phone` CSS and the symbols from
   `references/reference/customers.html`; render it light and dark) and show it to the user. Build only after the
   user approves it. The mockup shows, for iOS and Android: the list (large title, the add action, the search, the
   filter, the figures if the desktop has them, the rows), and the screen a row opens (Back, hero, the quick
   actions that apply, the facts that do not fit a row). Anything the desktop shows must appear on the phone, on
   the list or on the row's screen; say where each figure and column went.
5. Build a reference render for every screen: copy the shared `.phone` CSS and markup from
   `references/reference/customers.html`, add the screen for iOS and Android, and render it with
   `node references/render.js out/ref/`. Name files `UC-XXX-<screen>-<platform>-<scheme>.png`.

## Step 2: Compose the native mobile view where CSS cannot get there

Restyling is not enough when the desktop markup is the wrong shape for a phone (a wide `Grid`, a
two-pane master/detail, a long single-page form). For each such screen, build the native structure
for phones only, using the framework's own APIs and leaving the desktop path untouched:

| Desktop view | Native mobile view (from `SPEC.md`) | Holon / framework means |
|---|---|---|
| Grid or `ListingBundle` | Search, segmented filter or chips, grouped two-line rows with the key value right-aligned | `LitRendererBuilder.mobileListItem()`, the mobile grid column, `ViewMode` |
| Master-detail | List screen, then a detail screen with hero, quick actions and grouped facts; back navigation | `EntityDetailView` phone presentation, `Navigator` routes |
| Long form | Stepped form: grouped fields, one section at a time, save bar pinned at the bottom | `FormStepCard`, `EntityCreationForm`, `ResponsiveDiv` |
| Dashboard | Large title, four KPI cards, one chart, lists that need action | `ResponsiveDiv` slots, CSS grid |

**Recipe for a list screen and its detail** (the framework pieces that exist; check them before inventing any):

| Part of the phone screen | Framework means |
|---|---|
| Row: avatar, name, second line, status or value on the right, chevron | `ListingBundle` `.mobileViewColumn(LitRendererBuilder.<T>mobileListItem().withAvatar(..).withVendor(..).withNumber(..).withStatus(..).withChevron().build())`; the bundle switches the column on its own on phones |
| Row tap opens the record | `.onItemClickListener(ViewMode.MOBILE, e -> Navigator.get().navigateTo("<route>/" + key))`; with no such listener a tap opens a bottom sheet with the row actions |
| Figures strip | the desktop `ResponsiveDiv` of `Highlight`s plus the class `native-strip`: it scrolls sideways on phones |
| Add action | iOS: an icon button `only-mobile native-hide-android` in the header; Android: a `Fab` `only-mobile native-hide-ios`; the desktop button `only-desktop` |
| Large title, grey search, segmented filter, inset card | `native-look.css`, section 9, inside `.app-page`: no view code |
| Detail screen | a view with `native-detail` holding `native-detail__nav` (Back), `native-hero` (`Components.avatar`, name, email, `Components.statusBadge`), `native-quick` (buttons of the actions that apply), `native-label` + `native-group` holding `Components.keyValueList()` |
| Actions shared by the list and the detail | one class holding the dialogs and the predicates (the `UserActions` pattern), so the two screens cannot drift |

A part the table does not cover is a library gap: tell the user, and add it to the framework with their
approval, never to the view.

Read [`../holon-vaadin-flow-ui/references/holon-vaadin-ui.md`](../holon-vaadin-flow-ui/references/holon-vaadin-ui.md) and
[`../holon-vaadin-flow-ui/references/component-dictionary.md`](../holon-vaadin-flow-ui/references/component-dictionary.md)
before writing Java, follow [`../../../aiup-holon/rules/holon-stack.md`](../../../aiup-holon/rules/holon-stack.md), and keep the
same data binding, validation, security and i18n as the desktop view. Do not fork the business logic.
Record every composed screen and why CSS was not enough in `NOTES.md`.

## Step 3: Prove the patch is active

In the real app at 390px with an iPhone UA and a Pixel UA, light and dark, log
`html[data-platform]`, `--native-font`, `--lumo-font-family`, the loaded `native-look.css` and
`mobile-native.css` sheets, and whether `(max-width: 767px), (pointer: coarse)` matches. If anything
is missing, find the cause (stale jar or cache, missing `MobileNative.install()`, an override) and
fix it at the source. Do this once per run, not per UC.

## Step 4: Compare and fix, UC by UC

1. Open each route of the UC (log in, seed demo data first, see `/use-case-implement` demo data rules),
   screenshot it as iOS and Android, light and dark, next to its reference. List differences.
2. Fix them in `native-look.css`. Re-render until the screen matches. Include the app bar or tab
   bar, large-title header, grouped lists, bottom-bar labels and dark-mode filters when the UC uses them.
3. Re-check the UCs already done after each CSS change, since one rule can affect many screens.
4. Check the same routes at 1280px with a mouse device: they must look exactly as before.

## Step 5: Guard and report

- Run the build and tests. Add a test for each bug fixed (for example a CSS check that forbids
  `100vh` where `100dvh` is required).
- Write `NOTES.md` with one section per UC: screens checked, what was wrong, what changed, decisions
  made, what still needs a human.
- Put before/after PNGs in `out/compare/UC-XXX/`.

## Done when

- [ ] Every screen of every requested UC matches its reference on iOS and Android, light and dark
- [ ] The platform and stylesheet diagnostic passes in the real app
- [ ] No phone screen is a shrunk desktop layout; each follows a pattern from `SPEC.md`
- [ ] Every composed phone screen had an approved mockup before it was built, and everything the desktop shows is
      on the phone, on the list or on the screen a row opens
- [ ] Desktop rendering at 1280px is unchanged and no desktop file was edited
- [ ] Mobile mockups exist in the project for each UC that only had a desktop one
- [ ] `NOTES.md` and `out/compare/UC-XXX/` exist; changes committed on a branch; nothing pushed

## Constraints

- Visual work only: follow `rules/native-look.md`; the Holon-only rule (no new component classes, no CSS in Java, `// FALLBACK:` justification) from `aiup-holon/rules/holon-stack.md` still applies.
- Never change the specification or the domain model; a screen gap is recorded, not invented.
