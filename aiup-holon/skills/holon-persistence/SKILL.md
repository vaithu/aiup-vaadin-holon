---
name: holon-persistence
description: >
  Implements the persistence (and service) layer of a use case (UC-XXX) with Holon Platform: the JPA entity
  annotated with Holon meta-annotations and Jakarta Validation constraints, the BeanPropertySet companion
  `<Entity>Model`, I18N resource bundles, a BeanDatastoreHelper-backed `<Entity>Service` and a mapping test, in
  package-by-feature layout with the audit base class and no repository by default. Use when the user asks to
  "implement the persistence layer of UC-001", "add the domain layer", "create a service for an entity", "bridge
  JPA with Holon", "add property set", or mentions BeanPropertySet, BeanDatastoreHelper, or Holon Datastore.
  Normally run by /use-case-implement as the Persistence layer; it can also be run directly.
argument-hint: "[UC-XXX or EntityName or package path]"
---

# Holon Persistence (domain, model, service)

## Layer contract

- **Consumes** the Handover of the Migration layer (`/flyway-schema`): tables, columns, sequences, constraints. Without
  one, the migrations under `db/migration` are the schema.
- **Produces** what the UI layer calls: `<Entity>`, `<Entity>Model`, `<Entity>Service` (`findSlice`, `findOrCreate`, save,
  delete) — listed in the Handover below. In this stack the Service row of `docs/architecture/stack.md` is `–`: the
  `BeanDatastoreHelper` service is the transaction boundary and the view calls it (the "thin UI + domain" design of the
  layer catalog; record it in an ADR).
- **Never touches** views, tests, migrations, or `docs/` other than this skill's rows of the Markers table in
  `docs/architecture/stack.md` and new sections of `docs/open_questions.md`.
- **Run from `/use-case-implement`**: inherit its inputs, status check, gap answers and reconcile rules; do not repeat
  them. **Run directly**: read the use case, check its `**Status:**`, read only the `FR-/NFR-/C-` rows it links, never
  close a spec gap with an assumption (record it in `docs/open_questions.md`), reconcile existing code.
- Rules: [`../../rules/holon-stack.md`](../../rules/holon-stack.md). References: [`references/bean-model.md`](references/bean-model.md),
  [`references/datastore-patterns.md`](references/datastore-patterns.md), [`references/audit-wiring.md`](references/audit-wiring.md).

### Markers

| Layer | Skill | Kind | Marker to grep for |
|---|---|---|---|
| Persistence | holon-persistence | Code | `UC-XXX` in the service's class Javadoc |
| Persistence | holon-persistence | Code | `// UC-XXX BR-YYY:` directly above the code that enforces the rule |
| Persistence | holon-persistence | Name | `<Entity>Model` interface in `<feature>.model` and `<Entity>Service` in `<feature>.service` |

### Handover

End the report with: Entities and Models created, the service methods (name, parameters, return type, exceptions),
the lookup entities and their `findOrCreate`, and gaps recorded in `docs/open_questions.md`. Next layer:
`/holon-vaadin-flow-ui UC-XXX`.

# JPA → Holon Platform Domain Layer

Convert the JPA entity (or entities) identified by $ARGUMENTS into a Holon Platform domain
layer. Each entity produces **four artefacts** in a single pass:

1. **The entity** — annotated with `@Caption` (I18N) and Jakarta Validation constraints,
   extending the project's audit base class.
2. **`<Entity>Model`** — a companion interface **in `<feature>.model`** holding the
   `BeanPropertySet<T>`, typed property constants, and named sub-sets for listing and form.
3. **Resource bundles** — keys appended to `messages.properties` (captions) and
   `ValidationMessages.properties` (validation texts) under `src/main/resources/`.
4. **`<Entity>Service`** — a Spring `@Service` that reads and writes only through
   `BeanDatastoreHelper<T>`.

The mapping test of each entity belongs to `/holon-persistence-test`, not to this skill: `/use-case-implement` writes no tests.

There is **no repository** by default (Step 4).

## Fresh project: the build file

Without a `pom.xml`, start from [`references/pom-skeleton.xml`](references/pom-skeleton.xml). It follows the "Parent POM" rule of
`holon-stack.md`: parent `com.iyensoft:parent:2.1.0`, `org.junit:junit-bom` imported **before** `spring-boot-dependencies`, the
holon-saas, Vaadin and Holon Vaadin Flow BOMs, `iyen-core` (not pulled in by the starter), `spring-boot-starter-flyway` +
`flyway-database-postgresql`. A dependency with a version of its own is asked first (`/use-case-implement`, Decision Rights);
`iyen-core` is such a dependency when only a snapshot is installed: say so and recommend `/architecture-decision`.

## The project decides, not this skill

Read these before generating; where they differ from this file, they win:

| Read | Decides |
|---|---|
| `docs/entity_model.md` | the attributes, types, lengths, which entities are tenant or platform (`**Schema:**`) |
| `docs/architecture/stack.md` and the team's architecture documents | module layout, package layout, naming, conventions, persistence notes |
| `rules/holon-stack.md` (this plugin) | allowed and banned imports, idioms, the holon-saas carve-out |
| `src/main/resources/db/**` | the real table and column names, sequence `INCREMENT BY` |

The entity is **generated from the entity model and the migrations**, not the other way
round. A column the entity maps must exist in the migration, with the same name and type.

## Background: how Holon bridges JPA

`holon-jpa-bean-processors` registers `BeanPropertyPostProcessor` implementations that read
JPA annotations when a bean is introspected:

| JPA annotation | Holon effect |
|---|---|
| `@Id` | property marked as **identifier** |
| `@Column(nullable = false)` | property marked **required** |
| `@Column(updatable = false)` | property marked **read-only** |
| `@Column(name = "...")` | column name registered as the property path |
| `@Transient` | **no effect on a scalar getter** — do not rely on it (holon-saas checklist section 2) |
| `@OneToMany`, `@ManyToMany` | collection — add `@Ignore`; **never** `@ElementCollection` |
| `@ManyToOne`, `@OneToOne` | FK reference — add `@Ignore`, `fetch = LAZY`; expose the FK id as a `Long` field |
| `@Enumerated` | **forbidden** — replace with a `Long <field>Id` FK to a lookup table |

## Package layout (package by feature)

```
com.<org>.<app>.<feature>/            e.g. customer/, inventory/, or shared/ for cross-feature entities
  bean/<Entity>.java                  the JPA entity
  model/<Entity>Model.java            Holon property model (Step 2)
  service/<Entity>Service.java        BeanDatastoreHelper service (Step 5)
  views/                              written by the UI layer skill
com.<org>.<app>.shared/
  AuditedEntity.java                  audit base class, written once (Step 1)
src/main/resources/
  messages.properties                 captions (Step 3)
  ValidationMessages.properties       validation texts (Step 3)
```

There are exactly four role sub-packages below a feature (`bean`, `model`, `service`, `views`) and no top-level `domain/` or other layer packages. An entity used by two or
more features and owned by neither goes in `shared`; keep `shared` small.

## Step 0 — JPA anti-pattern guardrail (blocking)

**Read [`../../rules/jpa-anti-patterns.md`](../../rules/jpa-anti-patterns.md) before writing
anything.**

- **Pass 1** — if an entity already exists, scan it against the Detection Table and report a
  findings list. Fix findings this skill rewrites anyway (enums → lookup FK, missing
  `@Version`, `LocalDateTime` → `Instant`); ask before touching anything else.
- **Pass 2** — before writing, scan what you are about to emit. Zero 🛑 findings; ⚠️ findings
  carry `// JPA-WAIVER(<id>): <justification>`.

Print the guardrail report in the final summary, or `✅ JPA anti-pattern guardrail: clean`.

## Step 1 — The entity and the audit base class

### 1a. The audit base class (once per project)

Every entity table carries `created_by`, `created_date`, `last_modified_by`,
`last_modified_date` and `version`. Put them in one `@MappedSuperclass`:

```java
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class AuditedEntity implements Serializable {
    @CreatedBy      @Column(name = "created_by", length = 100, nullable = false, updatable = false) private String createdBy;
    @CreatedDate    @Column(name = "created_date", nullable = false, updatable = false)             private Instant createdDate;
    @LastModifiedBy @Column(name = "last_modified_by", length = 100)                                private String lastModifiedBy;
    @LastModifiedDate @Column(name = "last_modified_date")                                          private Instant lastModifiedDate;
    @Version        @Column(name = "version", nullable = false)                                     private Long version;
    // public getter and setter for every field
}
```

The auditing annotations come from `org.springframework.data.annotation` and
`AuditingEntityListener` from `org.springframework.data.jpa.domain.support`; the holon-saas
carve-out in `holon-stack.md` allows them in this class only. holon-saas fills them through its
`securityContextActorResolver`. Date-times are `Instant` and the columns are
`TIMESTAMP WITH TIME ZONE` (`JPA-008`).

### 1b. The entity

Rules, from the holon-saas checklist (section 2): a **public no-arg constructor**, a public
getter **and** setter for every persisted field, no `@ElementCollection`, no Lombok `@Data`
(`JPA-020`), `equals` on a business key and a constant `hashCode` (`JPA-021`), `toString()`
on scalar fields only, and an **entity name in lower case**: `@Entity(name = "country")`. The
Holon datastore queries an entity by its lower-cased class name, so the default name (`Country`)
fails at the first query (`Could not resolve root entity 'country'`).

```java
@Entity(name = "country")      // lower case: the Holon datastore looks the entity up by this name
@Table(name = "country")
public class Country extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "country_gen")
    @SequenceGenerator(name = "country_gen", sequenceName = "country_seq", allocationSize = 50)
    @Column(name = "id")
    private Long id;

    @NotBlank(message = "{country.code.notBlank}")
    @Size(max = 30, message = "{country.code.size}")
    @Caption(value = "Code", messageCode = "country.code")
    @Column(name = "code", length = 30, nullable = false, unique = true)
    private String code;
    ...
    public Country() { super(); }
}
```

- **`allocationSize` equals the migration's `INCREMENT BY`** (`JPA-007`).
- **Annotation order on a field:** validation → `@Caption` → JPA.
- **Validation:** `@NotBlank` + `@Size` for a required String, `@Size` for an optional one,
  `@NotNull` for a required non-String. A primitive (`boolean`) needs no `@NotNull`.
- **Message codes follow `holon-stack.md`: `<domain>.<field>`** (`country.code`,
  `customer.legalName`), **not** `<module>.<entity>.<field>.caption`. Validation keys are
  `{<domain>.<field>.<notBlank|notNull|size>}`.
- **Categorical values** are a `Long <field>Id` FK to a lookup entity, never an enum.
- **Associations** use `@Ignore` and `fetch = FetchType.LAZY`; expose the FK id as a field.
- **Fields to skip:** `id` and the audit fields get no `@Caption` and no validation.
- **Never remove or change an existing JPA annotation.**

## Step 2 — The `*Model` interface

**Path:** `<feature>.model`, next to the entity's `<feature>.bean`.

```java
@SuppressWarnings("rawtypes")
public interface CountryModel {

    BeanPropertySet<Country> PROPERTY_SET = BeanPropertySet.create(Country.class);

    NumericProperty<Long> ID = PROPERTY_SET.propertyNumeric("id");
    StringProperty CODE = PROPERTY_SET.propertyString("code");
    NumericProperty<Integer> SORT_ORDER = PROPERTY_SET.propertyNumeric("sortOrder");
    BooleanProperty ACTIVE = PROPERTY_SET.propertyBoolean("active");

    /** Listing columns; carries the identifier, as the datastore requires. */
    PropertySet LISTING = PropertySet.builderOf(ID, CODE, SORT_ORDER, ACTIVE).withIdentifier(ID).build();
    /** Create and edit fields; no id and no audit columns. */
    PropertySet FORM = PropertySet.builderOf(CODE, SORT_ORDER, ACTIVE).build();
}
```

Use the typed constants (`NumericProperty`, `StringProperty`, `BooleanProperty`,
`TemporalProperty`). A `BooleanProperty` has `isTrue()` and `isFalse()` once the holon-core change is in; with 12.0.0 use `eq(true)`. Constants are
`SCREAMING_SNAKE_CASE`; an embedded path is `"billingAddress.city"`. A `PropertySet` used with
the datastore declares `.withIdentifier(ID)`.

## Step 3 — Resource bundles

**Append** to `src/main/resources/messages.properties` and `ValidationMessages.properties`;
never overwrite another entity's keys.

```properties
# messages.properties
country.code=Code
country.sortOrder=Sort order
```
```properties
# ValidationMessages.properties
country.code.notBlank=Code is required
country.code.size=Code must be at most 30 characters
```

`spring.messages.basename=messages` belongs in `application.properties`; if that file does not
exist yet, say so in the report instead of creating a partial one.

## Step 4 — No repository

**Do not create a Spring Data repository.** All reads and writes go through
`BeanDatastoreHelper` (`holon-stack.md`: Spring Data is banned outside the holon-saas
carve-out). Create a plain `JpaRepository` only for an entity the Holon datastore cannot map
(holon-saas checklist section 6), with a `// FALLBACK: <reason>` comment, and never add a
method to it (`JPA-033`).

## Step 5 — The service

```java
@Service
public class CountryService {

    private final BeanDatastoreHelper<Country> helper;

    public CountryService(Datastore datastore) {
        this.helper = BeanDatastoreHelper.of(BeanDatastore.of(datastore), Country.class);
    }

    @Transactional(readOnly = true)
    public Stream<Country> findActive() {
        return helper.findAll(CountryModel.ACTIVE.eq(true), CountryModel.SORT_ORDER.asc());
    }

    @Transactional(readOnly = true)
    public Optional<Country> findByCode(String code) {
        return helper.findFirst(CountryModel.CODE.eq(code));
    }

    @Transactional
    public Country save(Country country) {
        // getResult() carries the generated id and the version. (A holon-datastore-jpa built before the JpaInsert
        // fix needs DefaultWriteOption.BRING_BACK_GENERATED_IDS as a second argument for the id.)
        return helper.save(country).getResult().orElse(country);
    }

    @Transactional
    public void delete(Country country) { helper.delete(country); }
}
```

### A service the screen builders read from

When the feature has a list, detail or form screen (`holon-vaadin-flow-ui`), the service is a **standalone Spring
service over `BeanDatastoreHelper`** with the methods the screen builders bind to. There is no `EntityService` base
class and no `iyen-spring` module in the library any more: do not extend or import one.

The names the service uses live once, in the entity's Model (the only place a property name is a string):

```java
public interface CustomerModel {

    BeanPropertySet<Customer> PROPERTY_SET = BeanPropertySet.create(Customer.class);

    NumericProperty<Long> ID = PROPERTY_SET.propertyNumeric("id");
    StringProperty NAME = PROPERTY_SET.propertyString("name");
}
```

```java
@Service
@Transactional(readOnly = true)
public class CustomerService {

    // Column and property names live once, in CustomerModel (PROPERTY_SET.propertyString("name") ...); never a string here
    private static final StringProperty NAME = CustomerModel.NAME;
    private static final NumericProperty<Long> IDENTIFIER = CustomerModel.ID;
    private static final String RESOURCE = "customers";   // same name as the form's .resource(...) and the list's .requires(...)

    private final BeanDatastoreHelper<Customer> customers;

    public CustomerService(Datastore datastore) {
        this.customers = BeanDatastoreHelper.of(datastore, Customer.class);
    }

    /** One chunk in the order the list asks for; the list binds it with .rows(service::fetch). */
    public Stream<Customer> fetch(int offset, int limit, String text, QueryFilter filter, QuerySort sort) {
        return customers.findStableSlice(limit, offset, withSearch(text, filter), sort == null ? NAME.asc() : sort)
                .toList().stream();
    }

    /** .count(service::count): null filter = all rows. */
    public long count(QueryFilter filter) { return filter == null ? customers.count() : customers.count(filter); }

    /** .positionOf(service::positionOf): rows before the item in the list's order, one COUNT; null = unknown. */
    public Integer positionOf(Customer item, String text, QueryFilter filter, QuerySort sort) {
        long index = customers.positionOf(item, withSearch(text, filter), sort == null ? NAME.asc() : sort);
        return index < 0 ? null : (int) Math.min(index, Integer.MAX_VALUE);
    }

    public Optional<Customer> findById(Long id) { return customers.findOne(IDENTIFIER.eq(id)); }
    public Optional<Customer> findFirst() { return customers.findStableSlice(1, 0, null, NAME.asc()).findFirst(); }

    @Transactional
    public Customer save(Customer c) {
        AccessPolicy.current().require(AccessPolicy.key(RESOURCE, c.getId() == null ? AccessPolicy.CREATE : AccessPolicy.UPDATE));
        // derive defaults here; UC-XXX BR-YYY when a rule
        return customers.save(c).getResult().orElse(c);
    }

    private static QueryFilter withSearch(String text, QueryFilter filter) {
        if (text == null || text.isBlank()) { return filter; }
        QueryFilter match = NAME.containsIgnoreCase(text);
        return filter == null ? match : match.and(filter);
    }
}
```

- **Permission:** the service enforces it. `save` requires `<resource>:CREATE` (id null) or `:UPDATE` through
  `AccessPolicy.current().require(...)`, whatever the UI showed. `AccessPolicy` is installed once and, in a holon-saas
  project, asks the tenant permission engine (see `screen-builders.md`, "Permissions"). Use `@RequiresPermission`
  (holon-saas aspect) on operations that are not create/update (approve, export).
- **Paging:** order by the sort made total by the id so `fetch` and `positionOf` agree; never load all rows.
- **Tenant isolation:** schema-per-tenant routing already scopes every query to the tenant. If the service caches
  counts, key that cache by tenant.

Imports: `com.holonplatform.core.datastore.Datastore`,
`com.holonplatform.core.datastore.beans.BeanDatastore`,
`com.holonplatform.core.datastore.beans.BeanDatastoreHelper` (**not**
`com.holonplatform.core.beans.…`).

Rules:

- **Constructor injection only.** The `Datastore` is a Spring bean; never `Context.get()`.
- **Transaction boundary is the service method.** Reads `@Transactional(readOnly = true)`,
  writes `@Transactional`; no `@Transactional` on a view (`JPA-038`).
- **`BeanDatastoreHelper` has no unbounded `findAll()` and no sort-only overload**, on purpose.
  Read a list with `findPage(page, size, sort)` or `findSlice(limit, offset, sort)`; use
  `findAll(filter, sort)` only for a set the filter keeps small, and never with a null filter.
- **A `Stream` is lazy**: the caller must be inside a transaction and close it with
  try-with-resources (`JPA-035`, `JPA-036`). Never `.toList()` in a UI fetch callback.
- **Never return `PropertyBox`.** Log every write at `INFO` with a readable field.
- **Writes go through `helper.save/insert/update/delete`**, never `repository.save()` (`JPA-040`).
- Hand-written queries use the `*Model` constants, not strings.

## Step 6 — No tests here

The mapping test (`HolonEntityMappingValidator`, entity name, property sets) is written by `/holon-persistence-test`; see its
"Entity mapping test" section. This skill writes no test class.

## Step 7 — Compile gate

```
mvn -q compile        # or ./mvnw compile when the project has a wrapper
```

Fix every error before the next entity. Common ones:

| Error | Fix |
|---|---|
| `cannot find symbol: BeanDatastoreHelper` | import `com.holonplatform.core.datastore.beans.BeanDatastoreHelper` |
| `findAll(QuerySort)` or `findAll()` not found | removed on purpose; use `findPage` / `findSlice`, see Step 5 |
| `isTrue()` not found on `BooleanProperty` | use `eq(true)` |
| tests fail at start with `IllegalAccessError … KotlinReflectionUtils` | mixed JUnit versions; import `org.junit:junit-bom` (see `holon-stack.md`, Parent POM) |
| `No qualifying bean of type 'Datastore'` | the holon-saas / Holon JPA starter is missing from the classpath |

A clean compile does not prove the SQL: also load the migrations (see the
`flyway-schema` skill), and say in the report what was **not** run (a real database,
PostgreSQL, the service itself).

## Step 8 — Repeat for `@Embeddable` classes

Add `@Caption` and validation to each field inside the `@Embeddable`, and its keys to both
bundles. The embedding entity needs no change; Holon flattens the nested bean.

## Constraints

- **Guardrail gate:** zero 🛑 findings, every ⚠️ waived inline, the report printed; a clean
  compile alone is not enough.
- **Every association explicitly `FetchType.LAZY`** (`JPA-001`); no `CascadeType.ALL`/`REMOVE`
  on the many side (`JPA-002`).
- **No `@Enumerated`, no Java enum for a domain value** — a lookup-table FK (`JPA-005`).
- **Every entity has `@Version`** (inherited from the audit base class) and uses `Instant`
  (`JPA-012`, `JPA-008`).
- **No Lombok `@Data` / `@EqualsAndHashCode` / `@ToString` on an entity** (`JPA-020`).
- **No repository** unless the datastore cannot map the entity, and then with a `FALLBACK` comment.
- **All writes through `BeanDatastoreHelper`.**
- **One `*Model` and one `*Service` per entity, in the entity's own feature — the bean in `<feature>.bean`, the model in `<feature>.model`, the service in `<feature>.service`.**
- **Append** to resource bundles; never overwrite.
- **Do not name a business field `version`** — the audit base class owns it.
- **Never remove or change an existing JPA annotation.**

## Type and import reference

| Type / annotation | Package |
|---|---|
| `@Caption(value, messageCode)` | `com.holonplatform.core.i18n` |
| `@Ignore` | `com.holonplatform.core.beans` |
| `@NotBlank`, `@NotNull`, `@Size` | `jakarta.validation.constraints` |
| `BeanPropertySet<T>` | `com.holonplatform.core.beans` |
| `NumericProperty`, `StringProperty`, `BooleanProperty`, `PropertySet` | `com.holonplatform.core.property` |
| `Datastore` | `com.holonplatform.core.datastore` |
| `BeanDatastore`, `BeanDatastoreHelper` | `com.holonplatform.core.datastore.beans` |
| `QueryFilter`, `QuerySort` | `com.holonplatform.core.query` |
| `HolonEntityMappingValidator` | `com.holonplatform.multitenant.testing` (holon-saas `tenant-core`) |
| `@CreatedBy`, `@CreatedDate`, `@LastModifiedBy`, `@LastModifiedDate` | `org.springframework.data.annotation` (audit base class only) |
| `AuditingEntityListener` | `org.springframework.data.jpa.domain.support` (audit base class only) |
