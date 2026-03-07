# Design-Driven Development (repo skill)

This document is the repo-local skill for design-driven development. **Consult it for all code changes.** New features use the full workflow (HLD → LLD → EARS → Plan). Bug fixes skip doc creation but still verify intent coherence before changing code.

## Critical rule: stop and iterate

**Stop after completing each phase.** Present the document to the user for review. Incorporate their numbered feedback. Only proceed to the next phase when explicitly approved. Do not rush through design to code.

## Workflow overview

1. **High-Level Design (HLD)** — Project vision and architecture. [docs/high-level-design.md](high-level-design.md)
2. **Low-Level Design (LLD)** — Component-specific technical design. [docs/llds/](llds/)
3. **EARS specifications** — Testable requirements with semantic IDs. [docs/specs/](specs/)
4. **Implementation plan** — Phases, checkboxes, definition of done. [docs/planning/](planning/)

## When to use

- **Full workflow (new docs)** for: new features, major refactors, significant behavior changes.
- **Coherence check only (no new docs)** for: bug fixes, quick changes (&lt;30 min), debugging. Still verify: do existing specs, tests, and code align? Fix docs before code if not.
- If unsure, use the full workflow.

## Phase 1: High-Level Design

Check if the project HLD exists: [docs/high-level-design.md](high-level-design.md).

For new projects or major features, create or update the HLD to cover:

- Problem statement and goals
- Target users and personas
- System architecture overview
- Key design decisions and trade-offs
- Non-goals (out of scope)

Stop and get user approval before proceeding.

## Phase 2: Low-Level Design

Create or update component-specific LLDs in [docs/llds/](llds/).

- Use narrative format for complex constraints and flows; structured format for APIs and data models.
- Include data models, error handling, edge cases. Reference the HLD.
- LLDs are pure design documents; they do not track implementation status.

Stop and get user approval before proceeding.

## Phase 3: EARS specifications

Create or update specs in [docs/specs/](specs/) using EARS syntax.

- **Semantic IDs**: `{FEATURE}-{TYPE}-{NNN}` (e.g. `AUTH-UI-001`, `REC-BE-003`).
- **Status markers**: `[x]` implemented, `[ ]` active gap, `[D]` deferred.
- Delete specs that are no longer wanted (do not just mark them).

Stop and get user approval before proceeding.

## Phase 4: Implementation plan

Create or update the execution plan in [docs/planning/](planning/) (with date suffix). Include phases, checkboxes, spec references, definition of done, and testing requirements.

Stop and get user approval before proceeding.

## Working downward (order of operations)

When adding or changing behavior, **always work from the top of the design stack downward**:

1. **HLD first** — Decide if the change affects vision, goals, architecture, or non-goals. If yes, update the HLD and get approval before touching LLD or specs.
2. **LLD second** — Decide if the change affects how components work. If yes, create or update the relevant LLD(s) and get approval before touching specs.
3. **Specs third** — Update EARS so requirements match the current HLD and LLD. Then implement.

Cascade changes downward: HLD → LLDs → EARS → tests → code. When one level changes, review and update each subsequent level. Delete obsolete specs; do not leave stale requirements in place.

## Maintaining intent coherence

- **Arrow of intent**: HLD → LLDs → EARS → Tests → Code. Each level translates the previous into more specific terms.
- **Before implementation**: Verify EARS trace to current LLD, tests trace to current EARS. If drift exists, fix docs first, then implement.
- **Code annotation**: Use `@spec` comments linking to EARS IDs in implementation and tests.

## References

- HLD: [docs/high-level-design.md](high-level-design.md)
- LLDs: [docs/llds/](llds/)
- Specs: [docs/specs/](specs/)
- Planning: [docs/planning/](planning/)
- EARS syntax and plan templates: see the design-driven-dev skill references (e.g. `ears-syntax.md`, `plan-templates.md`, `lld-templates.md`) in the skill package if available, or use standard EARS patterns and the plan structure in existing [docs/planning/](planning/) files.
