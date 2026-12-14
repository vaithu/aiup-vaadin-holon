# Native Look Rules

Every mobile or touch view must look like a native iOS or Android app. The look is defined once, in
framework CSS, and views inherit it.

- Source of truth: `skills/native-look/references/SPEC.md` and the pages in
  `skills/native-look/references/reference/`.
- Scope: `@media (max-width: 767px), (pointer: coarse)`. Dark mode follows the Lumo `theme="dark"`
  attribute on `html`, never `prefers-color-scheme`.
- Do **not** add per-view CSS for type size, spacing, radius, colour or bars. Use the `--native-*` tokens.
- Do **not** use `100vh` for full-height mobile layouts; use `100dvh`.
- Do **not** set `font-size` below 16px on inputs (iOS zooms).
- A use case implemented with `/use-case-implement`, `/implement-master-detail` or `/implement-from-html` is not done
  until `/native-look UC-XXX` has compared its screens with their references at 390px.
- Desktop is out of scope: this look never changes rendering above 767px on a mouse device, and desktop
  mockups stay the input to `/implement-from-html`.
- A composed phone screen has an approved phone mockup (`crm-mockup-mobile`) before it is built, and shows
  everything the desktop shows: on the list or on the screen a row opens. Restyling the desktop page is not done.
- Where the project says to ask first (a new component, CSS class, file, route or spec change), ask, even though
  `/native-look` otherwise runs without questions.
- A phone screen is never the desktop layout made narrow. Where the desktop shape does not fit (wide grid,
  two-pane master/detail, long form), compose a native mobile view for phones only, from the patterns in SPEC.md.
