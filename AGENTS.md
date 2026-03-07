# Agent instructions — Aria

## Design-driven development (required)

**All new features and non-trivial changes must follow design-driven development.** The design-driven development skill is installed in this repo as [docs/design-driven-development.md](docs/design-driven-development.md). Consult it before changing behavior or adding features.

- **New features or significant behavior changes**: Use the full workflow (HLD → LLD → EARS → Implementation plan). Do not skip to code.
- **Bug fixes or quick changes**: Skip creating new design docs, but still verify intent coherence (existing specs, tests, and code align) before changing code.
- When in doubt, use the full workflow.

### Working downward: where to start

When adding or changing behavior, **work from the top of the design stack downward**:

1. **High-Level Design (HLD)** — First decide whether the change affects vision, goals, architecture, or non-goals.  
   - If yes: update [docs/high-level-design.md](docs/high-level-design.md). Get approval, then cascade to step 2.  
   - If no: go to step 2.

2. **Low-Level Design (LLD)** — Then decide whether the change affects how a component works (APIs, data model, flows).  
   - If yes: create or update the relevant doc in [docs/llds/](docs/llds/). Get approval, then cascade to step 3.  
   - If no: go to step 3.

3. **EARS specs** — Then update testable requirements so they match the current HLD and LLD.  
   - Create or edit specs in [docs/specs/](docs/specs/) (semantic IDs, status markers). Get approval, then implement.

4. **Implementation** — Implement and annotate code with `@spec` where applicable. Track progress in [docs/planning/](docs/planning/) if there is an active plan.

**Cascade changes downward:** Any change at HLD must be reflected in LLD and specs before implementation. Any change at LLD must be reflected in specs before implementation. Keep the arrow of intent coherent: HLD → LLDs → EARS → tests → code.

## Repo layout

- **Design**: [docs/high-level-design.md](docs/high-level-design.md), [docs/llds/](docs/llds/), [docs/specs/](docs/specs/), [docs/planning/](docs/planning/).
- **App**: Next.js in `src/`, Convex in `convex/`. See [README.md](README.md) for stack and setup.
