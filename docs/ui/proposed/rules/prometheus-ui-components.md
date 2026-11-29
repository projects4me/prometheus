---
paths:
  - "prometheus/app/components/**"
  - "prometheus/app/templates/**"
---

# Prometheus UI components (Phase 4 design system)

> Proposed. At the switch-over this file moves to the Pr4M workspace's `.claude/rules/` (a workspace PR beside the
> Prometheus one).

- Before writing markup, find the screen spec (`prometheus/docs/ui/screens/`) and the component pages it links (`prometheus/docs/ui/components/`). Build only from those components; if none fits, stop and ask (`needs_input`).
- A component's options, states and "When it goes wrong" cases on its page are its contract: implement each state (loading, empty, error, read-only…) and each edge case, not only the happy path.
- Lists have four states (loaded, skeleton, empty with a next step, error with retry); use the matching `AppUi::Skeleton::*`.
- User text wraps anywhere; only fixed-slot interface labels truncate, and then carry the full text in a tooltip or `title`.
- Overlays: one at a time; Esc closes; focus moves in and returns to the trigger; modals use `AppUi::Modal` (backdrop scroll, full screen on phones); popovers in scroll areas follow `docs/ui/patterns/anchored-popovers.md`.
- Nothing that appears after load may push the page: toasts and banners float (`AppUi::Toast`, `AppUi::Banner`), validation messages use the reserved line.
- Field help is an info-icon tooltip on the label, never text under the field; validation on blur, then on change; on submit focus the first invalid field.
- Icon-only buttons carry `aria-label`; status and priority are never colour alone; tap targets reach 44px at ≤860px.
- Selectors for tests are `data-test-*` only; CSS and app JS never read them.
