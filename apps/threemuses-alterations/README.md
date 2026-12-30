# Three Muses Alterations Manager

This is the PageEngine-only Phase 1 application.

The route selects a JSON page definition, and the thin client runtime supplies
fixture data and the explicit named handlers required by those pages. Visual
composition comes from the shared Pixelated component registry; forms use the
shared FormEngine JSON contract.

Phase 1 includes the dashboard, intake, orders, and garment detail workflows.
The previous implementation is preserved in `apps/threemuses-alterations-old`
for reference. This replacement intentionally has no alterations-specific
visual components, persistence adapter, form registry, or generic handler
resolution.
