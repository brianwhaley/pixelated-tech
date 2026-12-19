# Three Muses Alterations Manager

## Objective

Create a simple alterations workspace that helps the Three Muses team:

- Capture an alteration once.
- Keep every garment visible, assigned, located, and moving.
- Reduce staff coordination, customer-status calls, missed deadlines, and rework.
- Give seamstresses a clear next action.
- Give management useful production, efficiency, and profitability visibility.

The first release should deliver value through daily production control while leaving commercial and accounting responsibilities to the systems that already own them.

## Users

- **Owner/manager:** configures services and business rules, reviews exceptions, monitors production, and reviews reports.
- **Counter/intake staff:** finds or creates customers, records garments and requested work, captures measurements and photos, and manages estimates, deposits, and appointments.
- **Seamstresses:** see assigned work, review garment instructions, record progress and labor, and flag questions, fitting needs, or rework.
- **Customer:** receives a clear estimate, appointment, status, payment, and pickup experience.

The initial system should support the current team of five employees and allow additional qualified seamstresses to be added later.

## System Premise

### Square owns the commercial record

Square remains authoritative for:

- Customers and CRM data
- Products and alteration services
- Prices and taxes
- Orders and order totals
- Invoices, deposits, payments, refunds, and receipts
- Appointments and appointment reminders
- Loyalty and other native Square customer communication

Square answers: **Who is the customer, what was purchased, what is owed, and what appointment or communication applies?**

### The custom app owns operations

The Alterations Manager owns:

- Guided intake and simplified staff experience
- Relationships between customers, orders, garments, and services needed for production
- Assignments and seamstress work queues
- Detailed production status and status history
- Rack locations and garment lookup
- Measurements, fitting notes, customer instructions, and internal notes
- Garment photos and alteration references
- Labor timing, productivity, capacity, and due-date coordination
- Quality control, corrections, and rework
- Operational notifications and exception views
- Management reporting

The custom app should make Square easier to use for alterations, not replace Square, duplicate accounting, or require staff to maintain two independent commercial records.

## Ownership Summary

The ownership terms in this table mean:

- **Data Owner:** Maintains the authoritative business record.
- **UI Owner:** Provides the primary interface for managing or viewing that record.
- **Workflow Owner:** Controls the process, rules, and state changes.
- **Reference Data Only:** Stores or displays identifiers or supporting information but does not own the record or workflow.

| Capability | Square | Alterations Manager |
|---|---|---|
| Customer and CRM record | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Alteration services, prices, and taxes | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Commercial order and balance | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Invoices, payments, refunds, and receipts | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Customer appointments | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Garment and service production records | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Detailed production status and history | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Customer-facing production status | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Rack location and garment lookup | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Measurements, fitting notes, and internal notes | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Garment photographs | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Assignment, labor, capacity, and productivity | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Operational notification triggers | Reference Data Only | Data Owner<br>UI Owner<br>Workflow Owner |
| Commercial payment and appointment messages | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |
| Accounting records | Data Owner<br>UI Owner<br>Workflow Owner | Reference Data Only |

## User Experience Principles

- Show one next action instead of exposing the whole process.
- Use defaults and automation wherever the business rule is known.
- Minimize typing and duplicate entry.
- Use plain-language garment and service descriptions.
- Make seamstress screens mobile-friendly.
- Make admin screens exception-focused.
- Keep advanced configuration out of normal intake.
- Let the system recommend dates, assignments, prices, and next actions.
- Require confirmation only when a decision has business or financial impact.

## Core Workflow

1. Find or create the customer.
2. Create one alteration order containing one or more garments.
3. For each garment, record the type, description, brand or identifying details, color, condition, customer instructions, requested services, measurements, and relevant photos.
4. Suggest services, labor time, price, materials, due date, and fitting requirements from configured business rules.
5. Allow staff to adjust unusual complexity, time, or price with an explanation.
6. Present the estimate for customer approval when required.
7. Create or update the commercial order, invoice, deposit, or payment.
8. Print or display a garment label with a non-sensitive QR code or barcode.
9. Assign the work, rack location, priority, and next action.
10. Move each garment through production, fitting, final adjustments, quality control, and pickup.
11. Notify the customer when a meaningful action is complete or required.
12. Record pickup, payment completion, and closure.

One customer order may contain multiple garments. Each garment must retain its own services, price, labor estimate, status, assignment, due date, fitting history, photos, and production history.

Initial production statuses should remain small and clear:

`Received → Assigned → In Progress → Ready for Fitting → Final Adjustments → Quality Control → Ready for Pickup → Completed`

Exception states:

`Awaiting Approval`, `Blocked`, `Rework`, `Cancelled`, and `Picked Up`.

## Business Requirements

### Dashboard and production control

- Show work that needs attention immediately.
- Group work by status, due date, assignment, rack location, fitting, quality control, pickup, and blocked reason.
- Highlight overdue, due-today, unassigned, stalled, unpaid, and rush work.
- Show the next action for each garment.
- Provide search by customer, order, garment, QR/barcode, rack location, status, and assignee.
- Allow staff to update status, assignment, priority, rack location, and due date without navigating through unnecessary screens.
- Preserve a history of meaningful production changes.

### Customer and garment intake

- Find an existing customer before creating a duplicate.
- Create a customer when no matching record exists.
- Support multiple garments in one order.
- Capture garment type, description, brand, color, condition, identifying details, and customer instructions.
- Capture alteration services separately for each garment.
- Capture measurements and fitting notes relevant to the requested work.
- Capture before, pinned-alteration, fitting, and final photographs when useful.
- Record requested date, rush status, fitting requirement, pickup preference, and communication preference.
- Generate a printable label with an opaque QR code or barcode.
- Keep intake short by making advanced fields optional until needed.

### Pricing, labor, and estimates

- Maintain a master catalog of common alteration services.
- Store expected labor time, standard price, materials, and applicable complexity guidance.
- Support garment/service combinations where price or time differs.
- Calculate estimated labor, price, materials, due date, and expected revenue per sewing hour.
- Allow a manager or authorized intake employee to override unusual estimates.
- Require an explanation for material price or labor-time overrides.
- Preserve the quoted price and estimated labor at the time of approval.
- Support estimate approval before work begins when required.
- Keep revenue-per-labor-hour separate from profit margin.
- Treat hourly revenue, labor cost, materials, processing fees, and other direct costs as configurable business assumptions.

### Scheduling and capacity

- Consider employee availability, skills, working schedules, holidays, fittings, due dates, rush work, and current workload.
- Warn staff when a proposed due date exceeds available production capacity.
- Recommend an assignment or queue position rather than requiring manual scheduling for every garment.
- Adjust production expectations when a fitting or rework cycle is added.
- Keep customer appointment booking separate from internal sewing capacity.
- Use Square Appointments for customer-facing fitting and pickup appointments where appropriate.
- Support appointment availability in 15-minute increments where supported by the commercial system.
- Prevent overlapping appointments for the same employee.
- Support a maximum of two simultaneous appointments if that matches the shop's staffing policy.
- Support same-day bookings and walk-in appointments when capacity permits.
- Record appointment cancellation and completion.
- Provide confirmation and reminder previews before customer messages are sent.
- Include confirmed appointments in sewing-capacity and due-date calculations.

### Seamstress workflow

- Show each seamstress only the work relevant to her role and assignments.
- Sort work by urgency, due date, fitting dependency, and priority.
- Show services, measurements, photos, notes, estimated time, and next action together.
- Provide simple actions for starting, pausing, completing, blocking, sending to fitting, sending to quality control, and returning for rework.
- Capture actual labor time with minimal interaction.
- Allow a manager to correct time entries with an explanation.
- Record questions, missing information, material needs, and rework reasons.
- Prevent a garment from being marked complete without required quality-control steps.

### Fittings, quality, and pickup

- Schedule or link fittings and pickups.
- Record fitting notes, requested changes, and final adjustments.
- Return a garment to the appropriate production state when a fitting creates more work.
- Provide a quality-control checklist before pickup.
- Record who completed quality control and when.
- Track ready-for-pickup garments and unpaid balances.
- Support pickup reminders and recurring reminders for garments not collected.

### Customer experience and communication

- Provide a simple customer-facing status and next action.
- Allow customers to access their alteration records by entering the phone number associated with their Square customer record.
- Send a one-time verification code by text to the entered phone number.
- Grant access only after the verification code is valid, unexpired, and successfully verified against the phone number associated with the Square customer.
- Normalize phone numbers consistently before matching them to Square customer records.
- Do not reveal whether a phone number exists in Square before verification succeeds.
- Rate-limit verification-code requests and verification attempts.
- Expire verification codes after a short configured period.
- Show only alteration records linked to the verified Square customer.
- Direct customers whose phone number does not match a Square customer record to contact the shop or use a staff-assisted verification process.
- Support estimate review and approval when required.
- Provide appointment, payment, invoice, receipt, and pickup links through the appropriate commercial system.
- Send status, fitting, ready-for-pickup, delay, and clarification notices when appropriate.
- Respect communication preferences and avoid duplicate messages from Square and the custom app.
- Maintain configurable notification triggers and templates for email and SMS.
- Record customer channel preferences and required consent for text or email communication.
- Allow staff to review, manage, suppress, and resend supported notifications.
- Support recurring reminders for ready garments that have not been picked up.
- Keep customer-facing status separate from detailed internal production status.
- Do not expose internal notes, employee performance, private photos, or sensitive operational details.
- Use simplified customer-facing statuses rather than exposing the full internal workflow:
  `Received`, `In Progress`, `Ready for Fitting`, `Ready for Pickup`, and `Completed`.
- Support the customer portal capabilities appropriate to the release:
  - View alteration status and estimated completion date.
  - View approved garment photographs and itemized alteration charges.
  - View deposits and remaining balance.
  - Pay an outstanding balance through Square.
  - Schedule, reschedule, and cancel fitting appointments.
  - Request a change to an alteration.
  - View previous alteration orders.
  - Download receipts.
  - Digitally approve estimates and accept alteration terms when required.

### Employee management and reporting

- Maintain employee roles, skills, availability, working schedules, and permissions.
- Provide separate authenticated access for managers, counter staff, and seamstresses.
- Use individual employee accounts rather than treating screen filtering as a security boundary.
- Show each employee only the operational records and actions permitted by her role and assignments.
- Restrict profitability, compensation, and employee-performance information to authorized management users.
- Assign work manually or through recommendations.
- Track estimated versus actual labor.
- Report turnaround time, work in progress, completed work, rework, utilization, and overdue work.
- Report revenue per labor hour and estimated margin separately.
- Support reporting by garment, service, employee, date range, and status.
- Provide management views for exceptions rather than requiring manual review of every order.

### Integrations

- Import and use the existing Square alteration service catalog.
- Link Square customers, orders, line items, invoices, payments, appointments, and receipts to operational work.
- Support Square Terminal for in-person payments where available.
- Use Square customer and appointment communication where it is the appropriate native capability.
- Validate Square's existing QuickBooks or other accounting connection before adding any custom accounting work.
- Add accounting reconciliation or reporting only when a specific gap remains after that validation.
- Do not create a second accounting ledger or independently post revenue, fees, taxes, deposits, refunds, or payments.
- Preserve enough linkage and history to reconcile commercial and operational records.

## Delivery Plan

The plan remains value-driven even though “value-first” is not part of the section title. It delivers a usable happy path in logical workflow slices, then adds exception and unhappy-path handling after the normal process is working. This approach gives the shop useful operational value sooner and lets actual usage identify which exceptions deserve priority.

### Guiding principles

- Deliver one complete, usable workflow slice at a time.
- Prioritize the normal customer and staff journey before lower-frequency exception automation.
- Keep each phase aligned to a meaningful workflow boundary rather than an arbitrary technical subsystem or user type.
- Include security, authorization, payment integrity, duplicate prevention, persistent data, and required quality-control gates when the related workflow is introduced.
- Do not build advanced optimization before the shop has real workflow data.
- Prioritize exception work by customer impact, shop time saved, deadline risk, and revenue protection.
- Keep commercial responsibilities in Square and production responsibilities in the Alterations Manager.
- Use observed shop friction to refine the order of later work.

### Phase 0 — Foundation and safe access

**Workflow boundary:** Establish the shared records and access controls required before any alteration can be managed reliably.

- Staff authentication and roles.
- Persistent shared records and recoverable production data.
- Customer, order, garment, service, assignment, status, rack, and history concepts.
- Square identifiers and commercial-record links.
- Initial service, status, due-date, and rack conventions.
- Authorization enforcement, duplicate prevention, and protection against invalid destructive actions.

### Phase 1 — Customer and garment intake

**Workflow boundary:** Create a complete alteration record that is ready to be estimated.

- Customer lookup.
- Guided intake.
- One or more garments per order.
- Garment type, description, brand, color, condition, and identifying details.
- Measurements, customer instructions, and photos.
- Requested services.
- Requested date, fitting requirement, pickup preference, and communication preference.
- Printable garment label and QR/barcode.

### Phase 2 — Estimate and commercial handoff

**Workflow boundary:** Turn the alteration request into an approved commercial record without duplicate entry.

- Service catalog selection.
- Pricing defaults.
- Labor and materials estimates.
- Complexity and due-date guidance.
- Estimate approval.
- Authorized overrides.
- Square order, invoice, deposit, payment, and receipt linkage.
- Commercial balance display.

### Phase 3 — Production visibility and assignment

**Workflow boundary:** Make accepted work visible, findable, located, prioritized, and assigned.

- Production dashboard.
- Search and QR/barcode lookup.
- Garment detail view.
- Assignment.
- Priority.
- Rack location.
- Due date.
- Work queue ordering.
- Clear next action.

### Phase 4 — Seamstress production

**Workflow boundary:** Move an assigned garment through normal production.

- Personal work queue.
- Mobile-friendly garment details.
- Services, measurements, photos, and instructions.
- Start, pause, and complete actions.
- Labor timing.
- Status history.
- Movement to fitting and quality control.

### Phase 5 — Fitting, quality control, and pickup

**Workflow boundary:** Move completed production through fitting and quality control to customer pickup.

- Square Appointments linkage.
- Fitting notes.
- Final adjustments.
- Quality-control checklist.
- Ready-for-pickup workflow.
- Pickup and balance information.
- Customer-facing production status.
- Standard pickup communication.

### Phase 6 — Customer self-service and notifications

**Workflow boundary:** Let the customer securely review and complete the normal customer-facing journey.

- Phone-number lookup against the Square customer record.
- One-time SMS verification code.
- Customer alteration status.
- Estimated completion date.
- Approved photos.
- Itemized charges.
- Deposits and balance.
- Square balance payment.
- Appointment scheduling, rescheduling, and cancellation.
- Estimate approval and terms acceptance.
- Notification templates and standard status notifications.

### Phase 7 — Management visibility

**Workflow boundary:** Give management the information needed to operate and improve the normal workflow.

- Employee profiles, skills, schedules, and permissions.
- Capacity planning.
- Assignment recommendations.
- Turnaround reporting.
- Labor and productivity reporting.
- Utilization and rework reporting.
- Revenue-per-labor-hour reporting.
- Basic profitability projections.
- Operational notification configuration.

### Phase 8 — Exception and unhappy-path operations

**Workflow boundary:** Resolve the failures and unusual conditions identified after the normal workflow is in use.

- Unassigned, overdue, stalled, blocked, and unpaid work.
- Missing information and material needs.
- Estimate changes and rejected approvals.
- Fitting changes and post-quality-control rework.
- Cancelled and rescheduled appointments.
- Failed or suppressed notifications.
- Uncollected garments and recurring reminders.
- Staff recovery workflows.
- Advanced capacity warnings.
- Automatic scheduling.
- Lower-frequency automation and optimization.

### Later phases

- Accounting reconciliation or reporting only if Square's existing accounting connection is insufficient.
- Advanced pricing intelligence and minimum hourly standards.
- Commissions and payroll reporting.
- AI-assisted communication.
- Multi-location support.
- Broad inventory management.
- Expanded customer accounts and portal features.

### Why the plan is structured this way

The phases follow the garment through the shop:

1. Establish the record and safe access.
2. Capture the customer and garment.
3. Estimate and create the commercial handoff.
4. Plan and assign production.
5. Perform the alteration.
6. Complete fitting, quality control, and pickup.
7. Let the customer self-serve.
8. Measure and improve the operation.
9. Resolve exceptions after the normal workflow is proven.

The boundaries reflect dependencies:

- A garment must exist before it can be estimated.
- An approved commercial record must exist before production can be managed reliably.
- Production planning must exist before seamstress queues are useful.
- Detailed production status must exist before customer status or portal features can be meaningful.
- Real operational data should exist before capacity recommendations, profitability reporting, and optimization are trusted.
- Exception priorities should be based on actual shop usage rather than assumptions made before launch.

This sequence creates a working happy-path system first while preserving a deliberate place for exception and unhappy-path work.

## Architecture Summary

- **Frontend:** Next.js App Router in the Three Muses platform.
- **Hosting:** AWS Amplify using the existing monorepo build pattern.
- **Commercial integration:** Existing shared Square integration, extended only for alteration workflows.
- **Authentication:** Existing platform patterns with role-based staff access.
- **Operational records:** Dedicated alteration data linked to Square identifiers.
- **Private assets:** Controlled garment photographs and related metadata.
- **Reporting:** Operational views derived from commercial and production activity.
- **Production data:** Persistent, shared, server-side data; browser-local storage is prototype-only.
- **Recovery:** Production records and private assets must be recoverable through the platform's established data-protection practices.

The requirements do not prescribe whether a particular field is stored in Square, AWS, or another service. The governing rule is that each field has one authoritative business owner and is not entered twice by staff.

## Scope and Non-Goals

The first release will not:

- Replace Square POS, CRM, catalog, invoices, payments, appointments, or accounting.
- Store card data or build a separate accounting ledger.
- Require customers to maintain a complex account.
- Implement advanced optimization before real workflow data exists.
- Recreate every screen from the original proposal when automation can replace it.
- Treat browser-local prototype data as an acceptable production data store.

## Open Business Questions

- Which Square plan and capabilities are available?
- Which customer notifications should be native Square messages?
- Should customer portal access use the verified Square phone number only, or should staff have an approved recovery process for customers with missing or outdated phone numbers?
- Are 15-minute appointment slots, two simultaneous appointments, same-day bookings, and walk-ins supported by the selected Square plan and consistent with shop policy?
- Which notification triggers, templates, reminder intervals, channels, and consent rules should be enabled?
- Which information is required at intake versus optional?
- What rack-location convention will the shop use?
- What are the due-date, rush, fitting, and capacity rules?
- What are the final status names shown to staff and customers?
- Which employees need manager, counter, or seamstress permissions?
- What photo retention and customer-consent rules should apply?
- Should profitability reporting target $70 per productive sewing hour?
- Should planning assume five productive sewing hours per employee per day, five working days per week, and 125 theoretical productive hours per week for five employees?
- Should owner labor be excluded from profitability calculations?
- How should employee compensation arrangements and additional direct costs be treated?
- Does Square already provide sufficient QuickBooks/accounting synchronization and reconciliation for this business?
