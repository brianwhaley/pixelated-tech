# Three Muses Alterations Manager

## Purpose

This application is a front-end operations prototype for The Three Muses of Bluffton. It is intentionally separate from the public Three Muses website and currently uses fictional fixture data plus browser localStorage.

The prototype demonstrates the production workflow without connecting to Square, a database, authentication, payment processing, email, SMS, accounting, or customer verification.

## Source-of-truth boundaries

- `src/app/config/pixelated.config.json` is the canonical configuration for this application.
- `pages/*.json` contains PageBuilder-compatible page composition.
- `forms/*.json` contains FormEngine-compatible form definitions.
- `data/*.json` contains fictional fixture records.
- `public/data/component-library.json` describes components available to page definitions and AI-assisted editing.
- localStorage contains only the working browser state for the prototype.

The public prototype configuration intentionally contains no `integrations` section. It is a public-safe copy of the app configuration, not a replacement for the canonical configuration and not the same mechanism as `getClientOnlyPixelatedConfig()`.

## PageBuilder contract

PageBuilder manages the shared component registry and can accept an application-provided registry when a genuinely application-specific visual component is needed. The current pages intentionally use small shared components rather than page-sized alterations components. Application code owns fixture data and named handlers; PageBuilder manages placement, nesting, supported properties, ordering, and serialized page JSON.

Example:

```json
{
  "component": "Table",
  "props": {
    "id": "orders-table",
    "data": "{{alterations.garmentRows}}",
    "sortable": true
  }
}
```

The intended shared extension point is an application-provided component registry:

```text
shared Pixelated registry
  + optional alterations application registry
  = registry available to PageBuilder
```

The component catalog in `public/data/component-library.json` documents the current generic component contract, binding syntax, and named handler contract. No alterations-specific page component is required for the current prototype.

## Front-end pages

1. Dashboard
2. New alteration order
3. Orders
4. Garment detail
5. Calendar and capacity
6. Appointments
7. Customer portal preview
8. Notifications
9. Square payments preview
10. Accounting
11. Profitability
12. Service catalog
13. Reports and configuration

The pages follow the garment through intake, production, fitting, quality control, and pickup. A single order can contain multiple garments, and each garment has its own services, status, assignment, rack, due date, labor, and notes.

## Two PageBuilder persistence streams

The page JSON contract is shared. Persistence is selected through an adapter:

```text
PageData
  + Local adapter: localStorage, fixture files, import/export
  + Contentful adapter: existing API-backed admin workflow
```

The local stream is for offline and front-end prototype work. The Contentful stream is for hosted CMS-managed pages. Contentful is optional; PageBuilder JSON can be imported from `src/app/data/pages`, loaded from `public/data/pages`, or persisted by localStorage without Contentful.

The existing Contentful save/load routes remain a separate adapter and should not become the only PageBuilder storage mechanism.

Tables remain display-oriented. A page may provide a named `handler` on a `Table` component to make rows keyboard- and pointer-activatable; the application handler receives the selected row and decides whether to navigate, open a detail view, or update application state. Forms remain the editing surface.

## Forms

Forms use the existing FormEngine JSON contract. The first example is `src/app/data/forms/alteration-intake.json`.

Form JSON may control labels, fields, ordering, supported validation, and options. Domain behavior that is not represented by a supported FormEngine field remains in the application component.

## Fixture data and localStorage

Fixture data is fictional and belongs in the data directory. The working browser state is stored under the `three-muses-alterations-orders` localStorage key.

The prototype can:

- Load the supplied fixture records.
- Create a fixture order.
- Search orders and garments.
- Update status, assignment, rack, and labor minutes.
- Reset localStorage to the supplied fixtures.

No localStorage value should be treated as production data or as a security boundary.

## Prototype sharing with ChatGPT

The intended customer workflow is deliberately simple:

1. Provide the customer the prototype package.
2. Explain the directory contract and component catalog.
3. Let the customer ask ChatGPT to modify a specific JSON file.
4. Import the changed page, form, configuration, or fixture file into the local prototype.
5. Test the change in the browser.
6. Return the changed files or package for comparison.

ChatGPT should be given:

- The relevant JSON file.
- `component-library.json`.
- The page and form contract in this document.
- The desired behavior and acceptance criteria.
- Any relevant Storybook component documentation.

ChatGPT should not be asked to invent arbitrary React components or modify integration code during this front-end phase.

## Bidirectional changes

The first comparison mechanism should be deterministic file comparison rather than automatic synchronization:

```text
Our package
  -> customer edits JSON locally
  -> customer tests in prototype
  -> customer returns changed files
  -> compare normalized JSON paths
  -> review and implement approved deltas
```

Keep one concern per file, stable IDs, stable formatting, and no generated timestamps in source JSON. A useful delta report should identify:

- Added or removed pages.
- Changed component names and props.
- Added or removed form fields.
- Changed public configuration paths.
- Added or changed fictional fixture records.

Automatic merge, conflict resolution, and reverse-generation from the working app are intentionally deferred.

## Front-end-only boundary

The following are represented as prototype assumptions or controlled front-end behavior:

- Production status transitions.
- Labor timing.
- Capacity calculations.
- Appointment previews.
- Quality-control and rework states.
- Customer-facing status mapping.
- Integration placeholders.

Deferred work includes:

- Staff authentication and authorization.
- Persistent shared records.
- Square customer/order/service/payment/appointment links.
- Secure customer verification.
- Real payments.
- Email and SMS.
- Accounting reconciliation.
- Production deployment.

Square remains the intended commercial system of record. The alterations manager is intended to own production operations, not duplicate Square accounting or payment records.

## Storage locations

Canonical application page definitions may live under `src/app/data/pages` and be imported by routes. Public prototype copies may live under `public/data/pages` so they can be downloaded or imported by the offline runtime. Neither location requires Contentful.

Never put secrets, private customer data, or integration credentials in `public`.
