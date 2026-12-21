# Holon Stack Rules

This file is the authoritative allow/ban list for every construction skill in `aiup-holon`.
Skills MUST read this file at the start of each code-generation task and enforce the rules below.

---

## LTS Version Pins

| Component | Artifact / Version | Source of truth |
|-----------|-------------------|-----------------|
| Java | 25 | — |
| Holon Core | `com.holon-platform.core:holon-core:12.0.0` | https://github.com/vaithu/holon-vaadin-flow |
| Holon Auth | `com.holon-platform.core:holon-auth:12.0.0` | https://github.com/vaithu/holon-vaadin-flow |
| Holon JPA Datastore Starter | `com.holon-platform.jpa:holon-datastore-jpa-spring-boot:12.0.0` | https://github.com/vaithu/holon-vaadin-flow |
| Parent POM | `com.iyensoft:parent:2.1.0` (every project inherits it; `com.holon-platform:parent` is banned). It pins `junit-jupiter-api` and `-engine` at 6.1.3 while Spring Boot's BOM manages the rest of JUnit at 6.0.3; import `org.junit:junit-bom:6.1.3` **before** `spring-boot-dependencies`, or no test starts | https://github.com/vaithu |
| Holon SaaS BOM | `com.holon-platform.multi-tenancy:holon-multi-tenancy-bom:1.0.0` | https://github.com/vaithu/holon-saas |
| Holon SaaS Starter | `com.holon-platform.multi-tenancy:holon-starter-multi-tenancy:1.0.0` | https://github.com/vaithu/holon-saas |
| Holon Vaadin Flow BOM | `com.holon-platform.vaadin:holon-vaadin-flow-bom:12.0.1` | https://github.com/vaithu/holon-vaadin-flow |
| Holon UI composites (`Components`, `ListingBundle`, `EntityFormPanel`, `AlertDialog`, `MasterDetailLayout` …) | `com.iyensoft.vaadin:iyen-core` — version managed by the Vaadin Flow BOM, but **not** pulled in by `holon-starter-vaadin-flow`: declare it explicitly | https://github.com/vaithu/holon-vaadin-flow |
| Holon Vaadin Flow | `com.holon-platform.vaadin:holon-vaadin-flow:12.0.1` | https://github.com/vaithu/holon-vaadin-flow |
| Holon Vaadin Flow Spring Boot | `com.holon-platform.vaadin:holon-vaadin-flow-spring-boot:12.0.1` | https://github.com/vaithu/holon-vaadin-flow |
| Vaadin Flow | `com.vaadin:vaadin-bom:25.3.0` | — |
| Vaadin AI (free core) | `com.vaadin:vaadin-ai-core-flow` (managed by `vaadin-bom`; requires Vaadin 25.1+) | — |
| Spring AI (optional LLM provider) | `org.springframework.ai:spring-ai-*` | — |
| LangChain4j (optional LLM provider) | `dev.langchain4j:langchain4j-*` | — |
| Spring Boot | `org.springframework.boot:spring-boot-starter:4.1.1` | — |
| Jakarta Servlet | `jakarta.servlet:jakarta.servlet-api:6.1.0` (Jakarta EE 11) | — |
| Flyway | `org.flywaydb:flyway-core:10.x` | — |
| PostgreSQL | `org.postgresql:postgresql:42.x` | — |
| JUnit | `org.junit.jupiter:junit-jupiter:5.x` | — |
| Testcontainers | `org.testcontainers:postgresql:latest` | — |
| Playwright | `com.microsoft.playwright:playwright:latest` | — |
| Vaadin Testbench Unit | `com.vaadin:vaadin-testbench-unit-junit5:latest` | — |

> **Holon 12.x source:** Holon 12.x artifacts target Vaadin 25.3 + Spring Boot 4.1 + Jakarta EE 11.
> Build from the fork at https://github.com/vaithu/holon-vaadin-flow (branch `modernize/java-20260526093038`)
> and install locally (`mvn install`) before using in application projects.

> **BOM usage:** Import `holon-vaadin-flow-bom` for Vaadin Flow types and `vaadin-bom` for Vaadin
> components. The Holon JPA Datastore is pulled in via the `holon-datastore-jpa-spring-boot` starter
> (no separate BOM required). The artifact `com.holon-platform:holon-bom` does **not** exist.

> **Datastore standard:** the persistence standard is the Holon **JPA** datastore, used through
> `BeanDatastore` and `BeanDatastoreHelper` (see *Persistence (BeanDatastoreHelper)* below). The Holon
> JDBC datastore (`com.holon-platform.jdbc:*`, `holon-datastore-jdbc`) is **not** used; skills must not
> add it. Raw `EntityManager` / Spring Data JPA remain fallbacks only, per the rules below.

---

## Allowed Dependencies

Skills MAY emit imports from these packages without justification:

```
com.holon-platform.*                    — all Holon modules
com.holonplatform.*                     — (same, alternate package root used in older artifacts)
org.springframework.boot:spring-boot-starter
                                        — bootstrap runtime only
com.holon-platform.*:holon-spring-boot-*
                                        — Holon Spring Boot starters (auto-config)
org.flywaydb:flyway-core               — schema migrations
org.springframework:spring-aspects     — Spring Data auditing (the audit columns) needs it on the classpath; versions come from Spring Boot
org.aspectj:aspectjweaver              — the holon-saas aspects (`@RequiresPermission`, `@AuditAction`, quotas, limits)
org.postgresql:postgresql              — PostgreSQL driver
org.junit.jupiter:*                    — test layer
org.testcontainers:*                   — test layer
com.microsoft.playwright:*             — E2E test layer
com.vaadin:vaadin-testbench-unit-junit5
                                        — Vaadin Browserless tests
com.iyensoft.vaadin.flow.components.*    — Holon UI composites from `iyen-core` (`Components`, `ListingBundle`, `EntityFormPanel`, …)
com.vaadin.flow.signals.*              — Vaadin Signals (reactive state; see §"Vaadin Signals" below)
com.vaadin.flow.ai.*                   — Vaadin AI orchestrator + LLM provider SPI (free `vaadin-ai-core-flow`)
com.vaadin.flow.component.ai.*         — Vaadin AI orchestrator components (free `vaadin-ai-core-flow`)
com.vaadin.flow.component.messages.*   — `MessageList` / `MessageInput` chat components (only within an `/ai-assistant` AI view; no Holon equivalent)
com.vaadin.flow.component.upload.*     — `Upload` / `UploadManager` for AI file attachments (only within an `/ai-assistant` AI view; no Holon equivalent)
org.springframework.ai.*               — Spring AI LLM provider integration (NOT covered by the Spring Security / Spring Data JPA bans)
dev.langchain4j.*                      — LangChain4j LLM provider integration (NOT covered by the Spring Security / Spring Data JPA bans)
```

> **AI integration carve-out.** The AI packages above are the **only** exception to the
> "raw Vaadin core components are banned" rule, and only inside an AI assistant view
> generated by `/ai-assistant`. Vaadin's `AIOrchestrator`, `LLMProvider`, and the chat
> (`MessageList` / `MessageInput`) and `Upload` components have **no Holon Vaadin Flow
> equivalent**, so they are permitted for the chat surface without a `// FALLBACK:` comment.
> Everything else in an AI view still follows the Holon-only rule (persistence via
> `Datastore` / `BeanDatastoreHelper`, security via Holon Auth, I18N via `Localizable`).
> `org.springframework.ai.*` and `dev.langchain4j.*` are LLM-framework adapters wired into
> the orchestrator through `LLMProvider`; they are explicitly **not** the banned
> `org.springframework.security.*` or `org.springframework.data.*` packages.

**Vaadin core components — BANNED.** Skills MUST NOT emit any import from:

```
com.vaadin:vaadin-core
com.vaadin.flow.component.*
```

If a UI need cannot be expressed with Holon Vaadin Flow components, the skill MUST
**stop immediately** and ask the developer:

> "There is no Holon Vaadin Flow equivalent for `<describe the specific thing>`.
> How would you like to handle this? Please provide a custom component, a Holon
> extension, or an alternative approach before I continue."

Do **not** silently fall back to raw Vaadin. Do **not** emit a `// FALLBACK:` comment
and continue. Wait for the developer's explicit guidance, then implement exactly what
they specify.

**UI source — components and CSS come from the library.** Every component and every style
an application uses comes from the Holon Vaadin Flow library (`holon-vaadin-flow` and the
`iyen-core` composites). Skills MUST NOT create a new component class, write CSS (no
`styles.css` additions, no `@media` rules, no token overrides, **not even as a last resort**),
or hard-code a colour, font or spacing in Java. When the library lacks something (an upload,
a signature pad, a tree, a date-range picker, a PDF export), the skill **stops and asks**; the
gap is closed in the library repository, where every project benefits, never in the
application. Stylesheets the library itself ships (for example `context://grid-cell.css`) and
the theme load (`@StyleSheet(Lumo.STYLESHEET)`) are not "writing CSS" and may be used.
A project's own `CLAUDE.md` may state this rule too; where a skill allows more (for example a
CSS "last resort"), the stricter project rule wins.

**Spring stereotypes** — Skills MAY emit `@Service`, `@Component`, and `@Repository`
**when the class needs to participate in Spring's lifecycle** (e.g. `@Transactional`,
`@EventListener`, `@Scheduled`, Spring Data callbacks). No `// FALLBACK:` comment is
required, but:

- Retrieving services via Holon `Context` remains the **preferred idiom**; reach for a
  Spring stereotype only when Spring lifecycle participation is actually needed.
- Dependencies MUST be supplied via **constructor injection** — `@Autowired` field or
  setter injection is banned (see below).

```java
@SpringBootApplication   // on the main application class only

@Service                 // permitted when Spring lifecycle is required
public class BillService {
    private final Datastore datastore;

    public BillService(Datastore datastore) {   // constructor injection — no @Autowired
        this.datastore = datastore;
    }
}
```

**Other Spring fallback** — Skills MAY use any other `org.springframework.*` core type
**only where Holon has no alternative**. The `// FALLBACK:` comment is required for those.

---

## Multi-Tenancy (holon-saas)

Every SaaS application uses the **`holon-saas`** framework for everything tenant-related.
Skills MUST NOT hand-roll tenant resolution, schema routing, tenant-scoped security, tenant
settings, audit, users, billing, quotas, rate limits or onboarding. Add the BOM and the single
starter; every module is expected and allowed.

| Concern | Module (`com.holon-platform.multi-tenancy:holon-multi-tenant-*`) | Use for |
|---|---|---|
| Tenant model and context | `core` | `TenantDetails`, `TenantContext`, `TenantPlan`, `TenantFeature`, lifecycle events |
| Datasource routing, schema isolation | `data` | schema-per-tenant routing, per-tenant Flyway migrations |
| Security | `security` | `TenantAwareUserDetails`, `TenantIsolationFilter`, tenant-aware `AuthContext` wiring |
| Onboarding / signup | `onboarding`, `signup` | tenant provisioning pipeline, `SignupService` (needs your `AccountCredentialsStore`) |
| Audit | `audit` | `@AuditAction`, pluggable audit storage |
| Settings | `settings` | per-tenant typed key/value settings (**country lives here**, see rule 5) |
| Users, roles, permissions, invitations | `users`, `permissions`, `invitations` | tenant user lifecycle and role-based permissions |
| Billing, quotas, limits | `billing`, `quotas`, `limits` | subscriptions and invoices, quotas, `@RateLimit` / `@TenantLimit` |
| Admin | `admin` | super-admin services (UI-agnostic) |
| Messaging, cache | `whatsapp`, `cache-redis` | WhatsApp Business API, Redis cache |

**Rules**

1. Tenant data is reached only through `TenantContext`; never read a tenant id from a request,
   header or session by hand.
2. Application code uses `Datastore` / `BeanDatastoreHelper` and Holon Auth. Only the carve-out
   below may touch Spring Security or JPA directly.
3. Follow `holon-saas/docs/new-saas-app-checklist.md` for properties, entity mapping and
   transaction boundaries; treat it as part of this rule set.
4. `spring.jpa.hibernate.ddl-auto=none`, `spring.jpa.open-in-view=false`,
   `spring.threads.virtual.enabled=true`, and `holon.tenant.data.dialect` must match the real
   database (`H2` for local dev, `POSTGRESQL` for production; `MYSQL` is not supported).
5. The tenant's **operating country** is a tenant `settings` value, read through the tenant
   settings service. It is never a column copied onto business entities and never taken from the
   user. Country-specific rules follow [`country-variation.md`](country-variation.md).
6. **Name every `@Entity` in lower case**: `@Entity(name = "country")` together with
   `@Table(name = "country")`. The Holon datastore queries an entity by its lower-cased class name, so
   the default entity name (`Country`) fails at the first query with
   `Could not resolve root entity 'country'`. holon-saas's own entities do the same
   (`@Entity(name = "tenantdetails")`). The mapping test asserts it (`jpa-to-holon-domain`, step 6).
7. **A write made before anyone is signed in needs a system auditor.** Sign-up, a scheduled job and the
   credentials store all write without an authenticated user, and holon-saas's
   `securityContextActorResolver` returns *no* auditor then (it is deliberate: Spring Data's "no
   auditor"), so the not-null `created_by` column stays empty and the insert fails. Point
   `@EnableJpaAuditing(auditorAwareRef = ...)` at an `AuditorAware<String>` that falls back to
   `system`: holon-saas's `ActorOrSystemAuditorAware` over the `ActorResolver` bean, or a lambda
   `() -> Optional.of(actorResolver.resolveActor())` in a holon-saas that predates it.
8. **JPA auditing needs `spring-aspects` on the classpath**; without it the application stops at start-up
   with "Could not configure Spring Data JPA auditing-feature". Add it with `aspectjweaver`, which the
   holon-saas aspects need as well.

### holon-saas carve-out for Spring Security and JPA

`holon-saas` is built on Spring Security and JPA. The bans below therefore have a narrow,
named exception, and **no `// FALLBACK:` comment is required** inside it:

| Banned item | Allowed only for |
|---|---|
| `org.springframework.security.core.*`, `org.springframework.security.config.*` | the `PasswordEncoder` bean, the `AccountCredentialsStore` implementation, and the `holon-saas` security wiring named in its checklist |
| `jakarta.persistence.*` | the tenant-owned `@Entity` classes the checklist requires (public no-arg constructor, getter and setter on every persisted field, no `@ElementCollection`) and `@EnableJpaAuditing(auditorAwareRef = "securityContextActorResolver")` |
| `org.springframework.data.*` | the plain `JpaRepository` route that checklist section 6 allows for entities Holon's Datastore cannot map |
| `org.springframework.data.annotation.{CreatedBy, CreatedDate, LastModifiedBy, LastModifiedDate}`, `org.springframework.data.jpa.domain.support.AuditingEntityListener` | the audit base class of the tenant-owned entities: the `@EnableJpaAuditing(auditorAwareRef = "securityContextActorResolver")` above is meaningless without them |

Everywhere else (views, domain beans, other services) the original bans apply unchanged,
including the JPA anti-pattern guardrail.

---

## Banned Imports

Skills MUST refuse to emit code containing any of the following. Verification:
`git grep -n '<import>' src/` — if any result exists outside a `// FALLBACK:` comment, it is a violation.

| Import / class | Reason | Correct alternative |
|---------------|--------|---------------------|
| `com.holonplatform.auth.annotations.Permitted` | **`@Permitted` does not exist in Holon Auth** — use `@Authenticate` (declarative login guard) + `@RolesAllowed` (permission guard) on the route class | `@Authenticate` + `jakarta.annotation.security.RolesAllowed` |
| `com.vaadin.flow.component.formlayout.FormLayout` (as a form container) | **Do not assemble forms manually with `FormLayout` + `Input` fields** — use `EntityFormPanel` instead | `com.iyensoft.vaadin.flow.components.EntityFormPanel` |
| `com.vaadin:vaadin-core` / `com.vaadin.flow.component.*` | **Raw Vaadin core components are banned.** If no Holon equivalent exists, stop and ask the developer. | Holon Vaadin Flow (`com.iyensoft.vaadin.flow.components.*`, plus `com.holonplatform.vaadin.flow.components.*` for `Input`, builders and `KanbanBoard`); ask developer if no equivalent |
| `com.vaadin.flow.ai.controller.*` built-in controllers (`GridAIController`, `ChartAIController`, `FormAIController`) / `com.vaadin:vaadin-ai-extensions-flow` | **Commercial Vaadin AI extensions** — require a paid subscription | Free `vaadin-ai-core-flow` + a **Holon-backed custom `AIController` / `DatabaseProvider`** |
| `com.holonplatform.core.property.PropertyBox` | **Use `Bean` + `BeanPropertySet` exclusively** | Plain JavaBean + `BeanPropertySet<T>` |
| `jakarta.persistence.*` / `javax.persistence.*` | JPA annotations — only allowed when used as Spring JPA fallback (when Holon `BeanDatastoreHelper`/`Datastore` cannot fulfil the query); requires a `// FALLBACK: BeanDatastoreHelper has no equivalent for <thing>` comment **and** a clean run of the [JPA anti-pattern guardrail](jpa-anti-patterns.md) | `@DataPath` / `@Identifier` on plain JavaBean |
| `org.hibernate.validator.constraints.*` | Hibernate-specific constraint annotations — use standard Jakarta Bean Validation instead | `jakarta.validation.constraints.*` (`@NotBlank`, `@NotNull`, `@Size`, `@Min`, `@Max`, `@Email`, etc.) |
| `org.springframework.data.jpa.*` | Spring Data JPA — use only as a fallback when `BeanDatastoreHelper`/`Datastore` cannot fulfil the requirement; requires a `// FALLBACK:` comment | `Datastore` + `BeanPropertySet` |
| `org.springframework.data.repository.*` | Spring Data repositories — use only as part of Spring JPA fallback; requires a `// FALLBACK:` comment | `Datastore` + `BeanPropertySet` |
| `org.springframework.web.bind.annotation.*` | Spring MVC REST — Vaadin IS the UI layer | n/a — no REST layer |
| `com.holon-platform:parent` (as a `<parent>`) | Legacy 1.1.x parent; all projects inherit the vendored parent | `com.iyensoft:parent:2.1.0` |
| `org.springframework.beans.factory.annotation.Autowired` | Field/setter injection — hides dependencies | **constructor injection** |
| `org.springframework.security.core.*` | Spring Security | Holon Auth: `Realm`, `Authenticator`, `AuthContext`, `Permission` |
| `org.springframework.security.config.*` | Spring Security config | Holon Auth bootstrap + filter-chain wiring only if Holon Auth requires it |
| `com.vaadin.flow.i18n.I18NProvider` and direct `UI.getCurrent().getTranslation(...)` usage | Keep localization consistent with Holon stack conventions | Holon Core i18n (`Localizable` + `LocalizationContext.require().getMessage(key, fallback)`) |
| `@Theme("<app-name>")` (`com.vaadin.flow.theme.Theme`) | Deprecated in Vaadin 25.3 — the `themes/<name>/` directory approach is removed | `@StyleSheet(Lumo.STYLESHEET)` (or `Aura.STYLESHEET`) on `AppShellConfigurator`; no CSS is written (see *UI source* above) |

> **Spring stereotypes note:** `@Service`, `@Component`, and `@Repository` are **permitted**
> (see *Allowed Dependencies*) when the class needs Spring lifecycle participation, but
> Holon `Context` wiring is still preferred and `@Autowired` remains banned — inject via
> constructors.

---

## JPA Anti-Patterns Guardrail

Whenever a skill emits JPA code — an `@Entity`, a `JpaRepository`, a `@Transactional`
service, or a `spring.jpa.*` property — it MUST run the guardrail defined in
[`jpa-anti-patterns.md`](jpa-anti-patterns.md) **before** writing the file.

The short version:

- 🛑 **BLOCK findings are never emitted.** Rewrite to the correct form, or stop and ask
  the developer. Emitting a blocked anti-pattern with an explanatory comment is a violation.
- ⚠️ **WARN findings** require an inline `// JPA-WAIVER(<id>): <one-line justification>`
  comment plus an entry in the final report.
- Every task that touched JPA code prints a **JPA anti-pattern guardrail** report, or
  `✅ JPA anti-pattern guardrail: clean`.

High-frequency 🛑 blockers (full table in [`jpa-anti-patterns.md`](jpa-anti-patterns.md)):
`FetchType.EAGER` (including the `@ManyToOne` default), `CascadeType.ALL`/`REMOVE` on the
many side, `@OneToMany` without `mappedBy`, `List` for `@ManyToMany`, `@Enumerated` /
Java enums for domain values, `GenerationType.AUTO`, missing `@Version`, Lombok `@Data`
on entities, `equals`/`hashCode` on a generated id, N+1 association access inside a loop,
`findAll()` inside a listing fetch callback, custom methods on a repository,
`repository.save()` for writes, and `open-in-view=true` / `ddl-auto=update`.

---

## Component Preferences

When Holon offers more than one component for the same job, Skills MUST emit the
preferred composite component below. The lower-level primitive is allowed **only** when
the preferred bundle cannot express the requirement, and every such use MUST be preceded
by `// FALLBACK: <preferred component> cannot express <thing>`. This applies to **Holon** primitives
only; it never licenses raw Vaadin, a new component class or CSS (see *UI source* above: stop and ask).

**A whole screen is declared with a screen builder** of `iyen-core` (the library's `AGENTS.md`): the list with
`Components.entityList(...)`, the detail with `Components.entityDetail(...)`, the create/edit form with
`Components.entityForm(...)` / `EntityFormDefinition`. `ListingBundle` and `EntityFormPanel` are what such a screen is
*built from*; use them directly only for a part that is not a whole screen (an embedded listing, a report, a form in a
tab or dialog). See `aiup-holon-vaadin` → `holon-vaadin-flow-ui/references/screen-builders.md`.

| UI concern | Preferred component | Do **not** use directly | Correct usage |
|-----------|---------------------|-------------------------|---------------|
| List screen | `Components.entityList(Bean.class)` in an `EntityListView<Bean>` | `ListingBundle`, `PropertyListing`, `VerticalLayout` assembly | override `define()`; lazy `.rows(service::fetch).count(service::count).positionOf(service::positionOf)` |
| Detail screen | `Components.entityDetail(new <E>ListView(service).define())` in an `EntityDetailView<Bean>` | hand-built layouts, in-place back swaps | `.entityLookup`, `.header`, `.heroStrip`, `.panel`, `.tab`, `.editFormDefinition` (override `define()`) |
| Create / edit screen | `Components.entityForm(Bean.class, Bean::new)` in an `EntityFormView<Bean>` | `EntityFormPanel` for a whole screen, `PropertyForm`, `FormLayout` + `Input` fields | override `defineShared()`; `.formStep(...)`, `.saveEntity(...)`, `.returnToList(...)` |
| Data grid inside a screen part | `com.iyensoft.vaadin.flow.components.ListingBundle` | `PropertyListing` | `Components.listing(Bean.class)` (a `ListingBundleBuilder`; `ListingBundle` has no static `builder`) |
| Form inside a screen part | `com.iyensoft.vaadin.flow.components.EntityFormPanel` | `PropertyForm`, `FormLayout` + individual `Input` fields | `EntityFormPanel.bean(Bean.class).build()` + `setBean()` / `getBean()` |

> `ListingBundle` wraps a `PropertyListing`; `EntityFormPanel` wraps a `PropertyForm`.
> Both bind to a `BeanPropertySet<T>` and work with plain beans — never `PropertyBox`.

> Colour is `Highlight.AccentColor` through one status map per entity; money, dates and initials go through `UIUtils`;
> The list reads through `.rows(...)`, `.count(...)` and `.positionOf(...)`, bound to a standalone Spring service over
> `BeanDatastoreHelper` (there is no `EntityService` base class any more).
> Nothing sits bare in a tab: a tab body is panels (a `KeyValueList`, a listing, the timeline each inside a `panel`).

### Form authoring rules

**Rule 1 — Never assemble a form from `FormLayout` + `Input` fields.**
A create / edit screen is an `EntityFormView` declared with `EntityFormDefinition` (screen builder). A form that is only a part of another screen uses `EntityFormPanel`. If neither can express a requirement, use a `// FALLBACK:` comment and fall back to the Holon `PropertyForm`; if that cannot either, stop and ask — never raw `FormLayout`, never a new component.

**Rule 2 — Validation lives on the bean, not in the UI.**
All validation constraints (`@NotNull`, `@NotBlank`, `@Size`, `@Min`, `@Max`, `@Email`, etc.) are declared as Jakarta Bean Validation annotations on the domain bean. `EntityFormPanel` reads them automatically via `.autoRequiredIndicators(true)` and fires validation on save — do not add manual `.required(...)` / `.withValidator(...)` calls to individual inputs inside `EntityFormPanel`.

**Rule 3 — Every dropdown / combobox value MUST be a lookup entity.**
Never hard-code a list of `String` items (e.g. `"PENDING"`, `"APPROVED"`) directly into a select input. Instead:

1. Create a dedicated lookup JavaBean for the selectable values (e.g. `Industry`, `Status`, `Country`) with at minimum `id` (`@Identifier`) and `name` fields.
2. Persist these records in a dedicated table managed by a Flyway migration.
3. Bind the form field via `.bind(...)` inside `EntityFormPanel` using a `singleSelect` whose items come from a service call:

```java
EntityFormPanel.bean(Customer.class)
    .bind("industryId", Input.singleSelect(Long.class)
        .label(Localizable.of("Industry", "customer.industry"))
        .items(industryNames.keySet())              // Map<Long, String> from the lookup service
        .itemCaptionGenerator(industryNames::get)
        .build())
    .autoRequiredIndicators(true)
    .saveButton(btn -> btn.text(Localizable.of("Save", "action.save")),
        customer -> customerService.save(customer))
    .build();
```

> Exception: there are **no** code-owned enums for domain values — every categorical status,
> type, category, or tier **must** come from a database lookup table (e.g. `order_status`,
> `customer_tier`). Never use an enum select input or Java enum types for domain values.
> All choices a user can select must be stored in a table and loaded via a lookup service call.

**Rule 4 — If no entity exists for a combobox value, create one.**
When the HTML mockup or use case shows a dropdown with user-manageable choices (industry, category, department, country, currency, etc.), infer a lookup entity for those values and produce the full stack: bean → model → service → Flyway migration → optional admin view. Link the parent entity to the lookup entity via a foreign-key `id` field (e.g. `Customer.industryId → industry.id`).

---

## Preferred Idioms

### Domain model

```java
import com.holonplatform.core.beans.DataPath;
import com.holonplatform.core.beans.Identifier;
import com.holonplatform.core.i18n.Caption;
import jakarta.validation.constraints.NotNull;

@DataPath("order")
public class Order {

    @Identifier
    @Caption(value = "ID", messageCode = "order.id")
    private Long id;

    @NotNull
    @DataPath("customer_name")
    @Caption(value = "Customer Name", messageCode = "order.customerName")
    private String customerName;

    @NotNull
    @DataPath("total_amount")
    @Caption(value = "Total Amount (USD)", messageCode = "order.totalAmount")
    private BigDecimal totalAmount;

    @NotNull
    @Caption(value = "Status", messageCode = "order.status")
    private Long statusId;          // FK to order_status lookup table — never a Java enum

    // standard getters / setters
}
```

> `@Caption(value, messageCode)` is **required on every user-visible field**. The
> `BeanPropertySet` reads it at build time; `ListingBundle` and `EntityFormPanel` use
> it automatically for column headers and field labels — no `.columnHeader()` /
> `.propertyCaption()` calls needed in the view.
>
> For **user-managed** dropdown values (e.g. `industryId`, `countryId`) declare a `Long` FK
> field that references a lookup entity — do **not** use a raw `String` with hard-coded options.

### Property set (Model interface)

Declare `BeanPropertySet` and all typed `PathProperty` constants in a companion
`Model` interface alongside the bean. This makes filter/sort expressions typesafe
and removes all raw string property lookups from service code.

Use **typed sub-types** wherever available — they expose the richer query expression API:
- `NumericProperty<T>` → `.count()`, `.sum()`, `.avg()`, `.min()`, `.max()`
- `StringProperty` → `.contains()`, `.startsWith()`, `.endsWith()`, case-insensitive variants
- `TemporalProperty<T>` → `.year()`, `.month()`, `.day()`, `.hour()`
- `BooleanProperty` → `.isTrue()`, `.isFalse()` (added to holon-core after 12.0.0; with 12.0.0 use `.eq(true)`, `.eq(false)`)

```java
// e.g. OrderModel.java — in <feature>.model, next to <feature>.bean.Order
public interface OrderModel {
    BeanPropertySet<Order> PROPERTY_SET = BeanPropertySet.create(Order.class);

    NumericProperty<Long>       ID         = PROPERTY_SET.propertyNumeric("id");
    StringProperty              STATUS     = PROPERTY_SET.propertyString("status");
    TemporalProperty<LocalDateTime> CREATED_AT = PROPERTY_SET.propertyTemporal("createdAt");
    // ... one constant per bean field

    // Any PropertySet used with the Datastore MUST declare .withIdentifier():
    PropertySet LISTING = PropertySet.builderOf(ID, STATUS, CREATED_AT)
        .withIdentifier(ID).build();

    // UI-only subsets (used with form.setBean()) do not need .withIdentifier():
    PropertySet FORM = PropertySet.builderOf(STATUS, CREATED_AT).build();
}
```

The bean itself does **not** carry a `PROPERTIES` constant — the Model interface owns it.

### Persistence (BeanDatastoreHelper)

Every service wraps a `BeanDatastoreHelper<T>` instance. **Always use its methods first.**
Only fall back to the raw `BeanDatastore` / `Datastore` when `BeanDatastoreHelper` has no
equivalent (add a `// FALLBACK:` comment).

**`helper.save(bean)` returns the generated id and the version** in `getResult()`; pass no option.
`BeanDatastore` asks for `DefaultWriteOption.BRING_BACK_GENERATED_IDS_AND_VERSION` on every insert, update
and save. A build of `holon-datastore-jpa` from before the `JpaInsert` fix honoured that option for the
version only, so on such a build the id stays `null`: pass `DefaultWriteOption.BRING_BACK_GENERATED_IDS` as
well, or take the fixed build. A following write that needs the id (a child row, a foreign key) depends on it.

```java
import com.holonplatform.core.datastore.beans.BeanDatastore;
import com.holonplatform.core.datastore.beans.BeanDatastoreHelper;

// Construct from the raw Datastore (in the service constructor)
BeanDatastoreHelper<Order> helper =
    BeanDatastoreHelper.of(BeanDatastore.of(datastore), Order.class);

// Read a bounded page (there is no unbounded findAll())
Stream<Order> firstPage = helper.findPage(0, 50, OrderModel.CREATED_AT.desc());

// Read the rows a filter selects, with a sort (the filter is required; use typed PathProperty from the Model interface)
Stream<Order> pending = helper.findAll(
    OrderModel.STATUS.eq("PENDING"),
    OrderModel.CREATED_AT.desc());

// Find single record
Optional<Order> order = helper.findFirst(OrderModel.ID.eq(id));

// Save (upsert: insert if @Identifier is null, update otherwise)
helper.save(order);

// Explicit insert / update
helper.insert(newOrder);
helper.update(existingOrder);

// Delete single bean
helper.delete(order);

// Bulk delete by filter
helper.bulkDelete(OrderModel.STATUS.eq("REJECTED"));

// Count / exists
long n  = helper.count(OrderModel.STATUS.eq("PENDING"));
boolean exists = helper.exists(OrderModel.ID.eq(id));

// Transaction
helper.withTransaction(tx -> {
    helper.save(order);
    helper.save(lineItem);
    tx.commit();
    return null;
});
```

**Helper pitfalls found by compiling against the library:**

- `BeanDatastoreHelper` has no `findAll()` without a filter and no sort-only overload, on purpose: reading every row is unbounded. Read a list with `findPage(page, size, sort)` or `findSlice(limit, offset, sort)`, and use `findAll(filter, sort)` only for a set the filter keeps naturally small; the filter must not be null. (holon-core removed the unbounded overloads after 12.0.0; with 12.0.0 they still compile but must not be used.)
- A `DateTime` attribute is an `Instant` in the bean and `TIMESTAMP WITH TIME ZONE` in the migration (`JPA-008`).

See [`skills/holon-persistence/references/datastore-patterns.md`](../skills/holon-persistence/references/datastore-patterns.md)
for the full method reference including pagination, bulk operations, and the typed Model
interface pattern.

### UI (Holon Vaadin Flow)

Screens are declared with the screen builders of `iyen-core` (`Components.entityList` /
`entityDetail` / `entityForm`), bound to a `BeanPropertySet`. `ListingBundle` and `EntityFormPanel`
(package `com.iyensoft.vaadin.flow.components`) serve parts of a screen; the lower-level
`PropertyListing` / `PropertyForm` primitives only when nothing above can express the need — see
**Component Preferences** above.

```java
import com.holonplatform.auth.annotations.Authenticate;
import com.iyensoft.vaadin.flow.components.Components;
import com.iyensoft.vaadin.flow.components.builders.EntityListBuilder;

import jakarta.annotation.security.RolesAllowed;

@Authenticate
@RolesAllowed("orders:view")
@PageTitle("Orders")
@Route(value = "orders", layout = MainLayout.class)
public final class OrderListView extends EntityListView<Order> {

    private final OrderService service;

    public OrderListView(OrderService service) {
        this.service = service;
    }

    /** Shared with the detail (master pane, via `new OrderListView(service).define()`) and the form (back target). */
    @Override
    protected EntityListBuilder<Order> define() {
        return Components.entityList(Order.class)
                .rows(service::fetch)                 // (offset, limit, text, filter, sort) -> Stream<Order>
                .count(service::count)
                .positionOf(service::positionOf)
                .route(OrderListView.class)
                .detail(OrderDetailView.class)
                .title("Orders")
                .create("New order", new OrderFormView(service).defineShared());
    }
}
```

```java
// A form that is only part of another screen (not a whole create/edit screen)
import com.iyensoft.vaadin.flow.components.EntityFormPanel;

// inside a tab, a panel hosts it (never bare in the tab)
EntityFormPanel<Order> form = EntityFormPanel.bean(Order.class).build();
form.setBean(existingOrder);            // populate from bean
Order updated = form.getBean();         // read back
```

```java
// Input component
Input<String> nameInput = Input.string()
    .label("Customer Name")
    .required()
    .build();
```

### Localization (Holon I18N)

- Localize every user-facing UI string (labels, button text, notifications, dialog captions,
  validation messages) with **Holon i18n**.
- Do not introduce Vaadin-specific i18n wiring (`I18NProvider`, direct `getTranslation(...)`).
- **Embed I18N in the bean:** annotate every user-visible field with
  `@Caption(value = "<fallback>", messageCode = "<domain>.<field>")` from
  `com.holonplatform.core.i18n.Caption`. `BeanPropertySet` reads these at startup and
  `ListingBundle` / `EntityFormPanel` resolve labels automatically — no `.columnHeader()` /
  `.propertyCaption()` overrides needed in view code.
- Keep translation keys stable and domain-scoped (e.g. `bill.vendorName`, `bill.approve`),
  and keep fallback text next to the key for readability in generated code snippets.
- **Always use** `Localizable.of(fallback, key)` inside component builders and
  `LocalizationContext.require().getMessage(key, fallback)` outside builders (e.g. in
  notification text, dialog text). Never embed raw English literals in user-facing strings.
- See `holon-vaadin-flow-ui/references/component-dictionary.md` (plugin `aiup-holon-vaadin`)
  for the full key naming convention and per-component I18N examples.

### Accessibility (A11Y — WCAG 2.1 AA)

The stack targets **WCAG 2.1 AA**. Skills MUST satisfy the following for every screen emitted:

- Every input has a visible label via `.label(Localizable.of(...))` — never use placeholder as the sole label. When the input is rendered from an `EntityFormPanel`, the label comes from the bean's `@Caption` annotation automatically.
- Every required field calls `.required(Localizable.of(...))` so `aria-required="true"` is set automatically. For bean-bound forms, annotate the field with `@NotNull` so `EntityFormPanel` applies this automatically.
- Every `Components.button()` has either visible text via `.text(Localizable.of(...))` or an explicit `aria-label` for icon-only buttons.
- Data grids (`ListingBundle`) have: `aria-label` on the grid element, column headers auto-resolved from `@Caption` on bean fields (override with `.columnHeader(prop, Localizable)` only when a view-specific label differs), and a translated empty-state message via `.setEmptyStateText(Localizable)`.
- Confirmation dialogs (`ConfirmDialog`) restore focus to the trigger element on close.
- `MainLayout` contains a visually-hidden skip-to-content link as its first focusable element.
- `SideNav` has `aria-label` set to the translated navigation landmark name.
- Error feedback uses `NotificationBuilder.create().error().build().open()` (sets `role="alert"`) or `ConfirmDialog` with a descriptive header.
- No CSS suppresses `:focus-visible` outline styles; no `tabindex` value > 0.
- See `holon-vaadin-flow-ui/references/component-dictionary.md` (plugin `aiup-holon-vaadin`)
  for the per-component A11Y checklist.

### Security (Holon Auth)

```java
// Realm bootstrap (one @Bean in a @SpringBootApplication class or @Configuration)
@Bean
public Realm realm() {
    return Realm.builder()
        .withAuthenticator(AccountCredentialsAuthenticator.create(accountProvider()))
        .withAuthorizer(Authorizer.create())
        .withDefaultAuthorization()
        .build();
}

// Route-level guard
@Authenticate
@RolesAllowed("bills:approve")
@Route("bills/approve")
public class BillApprovalView extends Layout { ... }

// Programmatic guard inside a view
if (!AuthContext.require().isPermitted("bills:approve")) {
    approveButton.setVisible(false);
}

// Check the current authenticated principal
Optional<String> username = AuthContext.require()
    .getAuthentication()
    .map(Authentication::getName);
```

### AI integration (Vaadin AI + Holon Datastore)

The free `vaadin-ai-core-flow` module supplies the non-visual `AIOrchestrator`, the
`LLMProvider` SPI, and the `AIController` / `DatabaseProvider` interfaces. Vaadin supplies
the **orchestrator + chat UI**; Holon supplies the **data/tools layer**; Spring AI or
LangChain4j supplies the **model**.

> **Free core only — commercial AI components are banned.** This stack uses **only** the
> free, open-source `vaadin-ai-core-flow` module. The commercial `vaadin-ai-extensions-flow`
> module and its built-in `GridAIController`, `ChartAIController`, and `FormAIController`
> **MUST NOT** be used or added as a dependency. Expose application data to the LLM through a
> **Holon-backed custom `AIController` / `DatabaseProvider`** instead — no commercial Vaadin
> subscription is required.

**Back the LLM's data access with Holon, not raw JDBC.** Implement a custom
`DatabaseProvider` / `AIController` whose query methods delegate to the injected Holon
`Datastore` (or a `BeanDatastoreHelper<T>`) — the same service layer the rest of the app
uses. Do **not** hand the LLM a raw `DataSource`/JDBC connection.

```java
// Holon-backed, read-only data access for the LLM. Tools/queries run through the
// Datastore; only the SCHEMA description is ever sent to the model — never row data.
public final class HolonDatabaseProvider implements DatabaseProvider {

    private final Datastore datastore;   // constructor-injected read-only Datastore — no @Autowired

    public HolonDatabaseProvider(Datastore datastore) {
        this.datastore = datastore;
    }

    @Override
    public String getSchema() {
        // Plain-text schema + business context; describe only the tables/columns the
        // LLM is allowed to see. Keep it minimal to reduce tokens and leak surface.
        return "customers(id BIGINT, name VARCHAR, tier_id BIGINT), ... Dialect: PostgreSQL.";
    }

    @Override
    public List<Map<String, Object>> executeQuery(String sql) {
        // Execute through the Datastore backed by a READ-ONLY account. Results are
        // rendered in the Grid/Chart only and are never returned to the LLM.
        ...
    }
}
```

Guardrails (see `ai-assistant/references/security-and-guardrails.md` (plugin `aiup-holon-vaadin`)):

- **Read-only account** — the LLM writes the SQL, so back `DatabaseProvider` with a
  database account restricted to read-only access to the exposed tables/views.
- **Schema-only boundary** — the model receives the schema string only; every row returned
  by `executeQuery` is rendered in the UI component and discarded from the request cycle.
- **Holon Auth still guards the view** — annotate the AI chat route with `@Authenticate` +
  `@RolesAllowed`, exactly like every other view.
- **System prompt is mandatory** — always pass a system prompt to `AIOrchestrator.builder(...)`.
- **One orchestrator per instance** — each provider/component/controller belongs to exactly
  one `AIOrchestrator`; create a fresh set per view.

Prerequisites for AI features:

- **`@Push`** on the `AppShellConfigurator` app-shell class — streaming responses require
  server push (synchronous mode does not, but streaming is the default).
- **Feature flag** `com.vaadin.experimental.aiComponents` enabled (e.g. in
  `src/main/resources/vaadin-featureflags.properties`) — the AI components are a preview
  feature in Vaadin 25.1+.


The `Datastore` is also a Spring bean registered by the Holon Spring Boot starter; inject it via constructor injection too.

```java
// Correct: Datastore injected via constructor — Spring resolves it from the application context
@Bean
public BillService billService(Datastore datastore) {
    return new BillService(datastore);
}
```

Never use `Context.get()` to look up the `Datastore` in application code — that pattern is
reserved for framework internals and legacy code only.

---

## Design Principles

Generated code MUST follow these principles in addition to the stack rules above:

- **Single Responsibility** — one service per aggregate/use-case concern; one view per screen.
  Do not create "god" services or views that mix persistence, business rules, and UI wiring.
- **Thin views, rich services** — `@Route` views handle layout, binding, and user events only.
  All persistence and business logic lives in a service class; views call the service.
- **Dependency inversion via injection** — depend on `Datastore` / service abstractions passed
  through constructors, never on globals, `@Autowired` fields, or `Context.get()` in application code.
- **Immutability where practical** — service dependencies are `private final`; prefer returning
  new/updated beans over mutating shared state.
- **Small, cohesive methods** — extract query/save/validation steps into named private methods
  rather than long constructors or event handlers.
- **No duplication** — share a single `BeanPropertySet<T>` constant per bean; reuse services
  across views instead of re-querying the Datastore inline.
- **Always lazy-load; never eagerly fetch** — `BeanDatastoreHelper.findAll(filter)`, `findPage(…)` and
  `findSlice(…)` return a `Stream<T>` backed by a server-side cursor. Pass that `Stream` directly to
  `ListingBundleBuilder.fetch(...)`, `KanbanBoard.setItems(...)`, and any other data-binding
  call. **Never call `.toList()` inside a UI fetch callback** — doing so materialises the
  entire result set in JVM heap before the grid renders a single row. Reserve `.toList()` for
  non-UI, in-memory operations (batch jobs, exports, unit tests).

## Validation & Error Handling

- **Validate at the boundary** — validate bean state in the service before `Datastore.save(...)`.
  Prefer Holon `Validator` / `PropertyBox`-free bean validation over ad-hoc `if` checks.
- **Bind form validation in the UI** — `PropertyForm` / `Input` components declare `.required()`
  and validators so invalid input is caught before submit; never rely on the DB to reject bad data.
- **Surface errors to the user** — catch expected failures in the view and show a Vaadin
  `Notification` (error variant); never swallow exceptions or print stack traces to the user.
- **Fail fast on missing resources** — resolving a `Context` resource uses `.orElseThrow(...)`
  with a descriptive `IllegalStateException`, not a silent `null`.
- **No empty catch blocks** — log (via SLF4J) and either rethrow or convert to a user-facing message.

## Transaction Boundaries

- **Boundary lives in the service, not the view** — a single service method is the unit of work;
  views never manage transactions.
- **Prefer `BeanDatastoreHelper.withTransaction(...)`** for multi-statement
  units of work; a lone `save`/`delete` runs in its own implicit transaction.
- **Use Spring `@Transactional` only** when a transaction must span multiple Datastore/service
  calls that Holon's transaction API cannot wrap — apply it on the service method, and the class
  may then be a `@Service` with constructor injection.
- **Keep transactions short** — no user interaction, remote calls, or long loops inside a
  transactional boundary.

## Naming & Package Conventions

- **Packages — feature-based layout, with four role sub-packages**

  Organise all classes by **feature** (the domain concept they belong to) first, and inside a feature by
  **role**: `bean`, `model`, `service`, `views` — exactly these four names. Classes that are genuinely
  cross-cutting and cannot be placed in a single feature go under `shared` (flat, no sub-packages).

  ```
  com.example.<app>
  ├── customer/                   ← everything about customers
  │   ├── bean/
  │   │   └── Customer.java           (JavaBean / JPA entity)
  │   ├── model/
  │   │   └── CustomerModel.java      (BeanPropertySet + PathProperty constants)
  │   ├── service/
  │   │   └── CustomerService.java    (BeanDatastoreHelper service)
  │   └── views/
  │       └── CustomerListView.java   (Vaadin views, dialogs, forms)
  ├── invoice/
  │   ├── bean/  model/  service/  views/
  └── shared/                     ← genuinely cross-cutting: auth config, base layout, utilities
      ├── MainLayout.java         (application shell)
      └── RealmConfig.java        (Holon Auth / Realm bootstrap)
  ```

  Rules:
  - A bean, its `BeanPropertySet`, its service, and its view(s) all live in the **same feature**, each in the sub-package of its role: `bean` (JavaBeans, enums-as-lookup beans), `model` (`<Entity>Model`), `service` (`<Entity>Service` and other business services), `views` (`@Route` views, dialogs, forms, view-only helpers).
  - Dependencies run one way inside a feature: `views` → `service` → `model` → `bean`. A `bean` depends on no other role package; `model` depends only on `bean`; `service` never on `views`.
  - Because roles are separate packages, anything another role package uses is `public`; keep everything else package-private.
  - Another feature is reached through its `service` package only (and the beans it returns), never through its `views` or its `model`.
  - If a class is used by two or more features and cannot be cleanly owned by either, place it in `shared`.
  - `shared` must not become a dumping ground — only truly cross-feature classes belong there.
  - There are no top-level `domain/`, `service/`, or `ui/` layer packages: a role package exists only below a feature.

- **Class-name suffixes** — beans use the entity name (`Bill`); model interfaces end in `Model` (`BillModel`); services end in `Service` (`BillService`); views end in `View` (`BillListView`, `BillDetailView`); auth config ends in `RealmConfig` / `Config`.
- **Constants** — `BeanPropertySet` and all `PathProperty` constants live in the `<Entity>Model` interface.
- **Routes** — `@Route` values are lowercase, hyphenated nouns (`"bills"`, `"bills/approve"`).
- **Logging** — use SLF4J (`LoggerFactory.getLogger(...)`); never `System.out` / `System.err`.



- [ ] No `PropertyBox` in emitted code (grep: `PropertyBox`)
- [ ] Services use `BeanDatastoreHelper<T>` for all persistence; raw `Datastore` / `BeanDatastore` chains only when `BeanDatastoreHelper` has no equivalent (with `// FALLBACK:` comment)
- [ ] A `<Entity>Model` interface exists per bean with `BeanPropertySet` + typed property constants (`NumericProperty`, `StringProperty`, `TemporalProperty`, `BooleanProperty`; `PathProperty<T>` only for a type none of them covers); no raw string property names in service code
- [ ] No column, table or property name as a string literal outside the `<Entity>Model` interface (`DataTarget.named`, `DataPath.create`, `PathProperty.create`, `.property("...")` in a service, query, test or security provider): use the Model constants (`BillModel.TARGET`, `BillModel.STATUS`)
- [ ] Every `PropertySet` that is used with the Datastore (query projections, listings) declares `.withIdentifier(ID)` — UI-only subsets (FORM) are exempt
- [ ] List, detail and create/edit screens use the screen builders (`Components.entityList/entityDetail/entityForm`); data grids inside a screen part use `ListingBundle`; bare `PropertyListing` only with a `// FALLBACK:` justification (grep: `PropertyListing`)
- [ ] Every `ListingBundle` calls `.emptyState()` or `.emptyState(customEmpty)` so a meaningful UI is shown when the app is first opened with no data (grep: `emptyState`)
- [ ] Forms use `EntityFormDefinition` (a whole screen) or `EntityFormPanel` (a part); bare `PropertyForm` only with a `// FALLBACK:` justification (grep: `PropertyForm`); no `FormLayout` + manual `Input` assembly in any form screen
- [ ] Every form field's validation constraints (`@NotNull`, `@NotBlank`, etc.) are on the bean — no manual `.required(...)` / `.withValidator(...)` calls inside `EntityFormPanel`
- [ ] Every dropdown / combobox whose items are user-managed data uses a lookup entity + service call for items — no hard-coded `String` lists passed directly to `singleSelect`/`multiSelect`
- [ ] No `@Autowired` — dependencies injected via constructors (grep: `@Autowired`)
- [ ] `@Service` / `@Component` / `@Repository` used only when Spring lifecycle is required (else prefer Holon `Context`)
- [ ] No Spring MVC (`@RestController`, `@GetMapping`, etc.)
- [ ] No Spring Security imports (unless filter-chain only, with `// FALLBACK:` comment)
- [ ] No `jakarta.persistence` / `javax.persistence` without a `// FALLBACK: BeanDatastoreHelper has no equivalent for <thing>` justification comment
- [ ] No Spring Data JPA / Spring Data Repository without a `// FALLBACK:` justification comment
- [ ] No raw Vaadin core components (`com.vaadin.flow.component.*`) — if no Holon equivalent exists, stop and ask the developer before proceeding
- [ ] Services injected via constructor into views and other Spring beans; any Spring bean uses constructor injection
- [ ] Auth guards present on every `@Route` that requires a role/permission
- [ ] BeanPropertySet constant is `public static final`
- [ ] Views are thin — persistence/business logic lives in a `*Service` class
- [ ] Bean state validated in the service before `helper.save(...)`; form inputs declare validators
- [ ] `java.util.Date` / `Calendar` properties have `.temporalType(TemporalType.DATE)` or `TemporalType.DATE_TIME` set
- [ ] No Java enum types used for domain values — every categorical value (status, type, tier, category) is a `Long` FK to a lookup table; lookup values loaded via a service call
- [ ] Errors surfaced via Vaadin `Notification`; no empty catch blocks; SLF4J logging (no `System.out`)
- [ ] Multi-statement units of work run inside a transaction boundary owned by the service
- [ ] Packages are feature-based (`customer/`, `invoice/`, etc.); cross-cutting classes go in `shared/`; no `domain/` / `service/` / `ui/` layer packages; classes use the standard suffixes
- [ ] Flyway migration uses sequences (not `SERIAL` / `IDENTITY`) for PKs
- [ ] **I18N** — every user-visible string uses `Localizable.of(fallback, key)` or `LocalizationContext.require().getMessage(key, fallback)`; no raw literals; no `getTranslation(...)`
- [ ] **`@Caption`** — every user-visible bean field carries `@Caption(value = "<fallback>", messageCode = "<domain>.<field>")`; mandatory fields also carry `@NotNull`
- [ ] **A11Y** — every input has `.label(...)`, required fields call `.required(...)`, icon-only buttons have `aria-label`, grids have `aria-label` + translated column headers + empty-state text, dialogs restore focus on close, skip-to-content link in `MainLayout`, no `:focus-visible` suppression in CSS

---

## Vaadin Signals

Vaadin Signals (`com.vaadin.flow.signals.*`) are the **only** allowed `com.vaadin.flow.*`
import beyond routing and server infrastructure. They are a first-class reactive primitive
shipped with Vaadin 25.1+ and have **no Holon equivalent**.

### When signals ARE the right choice

Use signals when the problem is **reactive state propagation** — either within a session
or across multiple sessions — and polling or explicit `refresh()` calls would be awkward:

| Use case | Signal type | Notes |
|----------|-------------|-------|
| Session-local flag (loading, form mode, selected tab) | `ValueSignal<Boolean>` / `ValueSignal<T>` | Scoped to one UI; non-serializable; cannot be used in transactions |
| Session-local reactive list (notifications, basket) | `ListSignal<T>` | Reactive list within one session |
| Live counter shared across all sessions | `SharedNumberSignal` | Atomic `increment()` / `decrement()` / `add()`; cluster-safe |
| Live value shared across all sessions (e.g. feature flag, current price) | `SharedValueSignal<T>` | Supports optimistic-lock `replace()` and `update()` |
| Real-time shared list (live feed, audit trail visible to all) | `SharedListSignal<T>` | Each entry is a `Node`; snapshot visible to all connected sessions |
| Computed / derived value | `Signal.computed()` or `Signal.cached()` | `computed` re-evaluates on every read; `cached` re-evaluates only when dependencies change |

**Prefer signals over click listeners for reactive UI state.** When an event handler needs
to change UI *state* (loading flag, visibility/enabled, status text, selected row shared
across panels, or a value seen across sessions), have the handler **set a signal** and let
`Signal.effect(component, …)` update every dependent component — do not imperatively mutate
several components inside the listener body. The listener stays (it receives the DOM event)
but shrinks to a one-line signal update.

### When signals are NOT the right choice

- **Standard CRUD data loaded from the database** — use Datastore + service + `ListingBundle`.
  A `SharedListSignal` is not a database — it holds in-memory state only.
- **Form data binding** — always use `EntityFormPanel` + `BeanPropertySet`.
- **Simple button → save → reload** — when the click has **no reactive UI state**, a regular
  click listener + `listing.refresh()` is cleaner. But as soon as the click also toggles UI
  state (loading flag, visibility, a value other components react to), move that state into a
  signal and update the components from `Signal.effect()` rather than inside the listener.
- **Server push of persisted records** — reload from Datastore after an `@EventListener`/`@Scheduled`
  tick via `UI.access()`, not a shared signal.

### Signal API quick reference (Vaadin 25.1+)

```java
import com.vaadin.flow.signals.Signal;
import com.vaadin.flow.signals.local.ValueSignal;
import com.vaadin.flow.signals.local.ListSignal;
import com.vaadin.flow.signals.shared.SharedValueSignal;
import com.vaadin.flow.signals.shared.SharedListSignal;
import com.vaadin.flow.signals.shared.SharedNumberSignal;
```

#### 1. Session-local reactive flag

```java
// Declared as a field in the view (non-Spring-managed):
private final ValueSignal<Boolean> loading = new ValueSignal<>(false);

// Wire a component effect — auto-enabled on attach, auto-disabled on detach:
Signal.effect(this, () -> progressBar.setVisible(loading.peek()));

// Toggle from a click listener (session lock already held):
saveButton.addClickListener(e -> {
    loading.set(true);
    try { service.save(bean); } finally { loading.set(false); }
});
```

#### 2. Real-time counter shared across sessions

```java
// Declare as a @Bean (application-scoped Spring singleton):
@Bean
public SharedNumberSignal activeUsersSignal() {
    return new SharedNumberSignal(0L);
}

// In the view — inject via constructor:
private final SharedNumberSignal activeUsers;

public DashboardView(SharedNumberSignal activeUsersSignal) {
    this.activeUsers = activeUsersSignal;
}

// Wire effect to the view component (auto-enabled on attach):
Signal.effect(this, () ->
    counterLabel.setText(String.valueOf(activeUsers.peek())));

// Increment when user arrives, decrement on detach:
@Override
protected void onAttach(AttachEvent event) {
    super.onAttach(event);
    activeUsers.increment();
}

@Override
protected void onDetach(DetachEvent event) {
    super.onDetach(event);
    activeUsers.decrement();
}
```

#### 3. Real-time shared value (e.g. live price, feature flag)

```java
@Bean
public SharedValueSignal<String> maintenanceMessage() {
    return new SharedValueSignal<>(String.class, "");
}

// Effect in view:
Signal.effect(this, () ->
    banner.setText(maintenanceMessage.peek()));

// Update from admin view:
maintenanceMessage.set("Scheduled downtime at 23:00 UTC");
```

#### 4. Computed / cached derived signal

```java
// Computed — re-evaluates on every read:
Signal<Integer> nameLength = () -> nameSignal.get().length();

// Cached — re-evaluates only when dependencies change:
var expensiveComputed = Signal.cached(Signal.computed(() -> slowCompute(input.get())));
```

### Rules

- Declare `SharedXSignal` instances as `@Bean` (application-scoped singleton) — **never** as
  a field inside a view or a `@Service`.
- Inject `SharedXSignal` beans into views via the **constructor** (no `@Autowired`).
- Always use `Signal.effect(component, () -> {...})` — not `unboundEffect(...)` — so the
  lifecycle is tied to the component's attach/detach and the session lock is handled automatically.
- `ValueSignal` and `ListSignal` are session-local; **never** assign them to a `@Bean` or
  a `static` field.
- `ValueSignal` cannot be used inside a signal transaction — use `SharedValueSignal` when
  transactional semantics are needed.
- Read a signal value in an effect via `.peek()` (no dependency tracking overhead) unless
  you deliberately need the effect to re-run when the value changes (then use `.get()`).
- **Prefer signals over imperative click-listener UI logic**: a click (or other event)
  handler that changes reactive UI state should set a signal and let `Signal.effect()`
  update the components — never scatter direct component mutations across the listener body.
