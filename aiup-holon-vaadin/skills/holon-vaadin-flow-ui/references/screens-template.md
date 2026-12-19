# Screen map template (`docs/architecture/screens.md`)

`/holon-vaadin-flow-ui` builds a route only when this file names it. Create it with the user before the first view;
a use case is the unit of work, a screen is the unit of UI.

```markdown
# Screens

| Screen   | Kind    | Routes (below `/t/<tenant>/`)                                        | Use cases                                                       | Roles                | Side navigation |
|----------|---------|----------------------------------------------------------------------|-----------------------------------------------------------------|----------------------|-----------------|
| Customer | 3 views | `customers` (list), `customers/:id` (detail), `customers/new` (new)  | UC-002 Browse Customer Catalog → list; UC-001 Create Customer → new | Sales Representative | Customers       |
```

- **Kind:** `3 views` (list, detail, new of one entity), `Page` (one view), `Tab/card/chip/column/action of <Screen>`
  (no route of its own), `No UI` (a job).
- **Use cases:** every `UC-XXX` the screen serves, with the part of the screen it is.
- **Roles:** the roles that may open the screen; they become `@RolesAllowed`.
- Mockups and detail decisions go in bullets below the table.
