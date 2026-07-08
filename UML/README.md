# HandeMade — UML & Architecture Docs

> Last updated: **2026-07-08** · Phases B1 + B2 + B2.5 complete · Admin API + signup OTP + contact form added · B3–B5 planned

This folder contains architecture documentation in two formats:

| Format | Purpose | Tool |
|--------|---------|------|
| `.md` | Easy reading in GitHub / VS Code (Mermaid diagrams) | Any markdown viewer |
| `.mdj` | Editable UML models | [StarUML](https://staruml.io/) |

## Files

| File | Description |
|------|-------------|
| [health-check.md](./health-check.md) | Project health & gap analysis |
| [01-class-diagram.md](./01-class-diagram.md) | Domain, backend layers, frontend classes |
| [02-pipeline.md](./02-pipeline.md) | HTTP, auth, product-create, buyer journey, dev workflow |
| [03-use-cases.md](./03-use-cases.md) | Actors & use cases with route access matrix |
| [04-adr-records.md](./04-adr-records.md) | Architecture Decision Records (ADR-001–009) |

## Editing `.mdj` files

1. Install [StarUML](https://staruml.io/download) (free for non-commercial use).
2. Open any `.mdj` file from this folder.
3. Diagrams appear under **Working Diagrams** in the Model Explorer — double-click to open:
   - `01-class-diagram.mdj` → **Domain**, **BackendLayers**, **Frontend**, **Overall Architecture**
   - `02-pipeline.mdj` → **HTTP Request Pipeline**, **Auth Token Pipeline**, **Signup Verification Pipeline**, **Contact Form Pipeline**, **Product Create Pipeline**, **Buyer Journey Pipeline**, **Dev Workflow Pipeline**
   - `03-use-cases.mdj` → **Guest Use Cases** (default), **Buyer**, **Seller**, **Admin**, **Use Cases Overview** (4-quadrant)
   - `04-adr-records.mdj` → **ADR Records**, **ADR Timeline**, **ADR Status**
4. Edit layout, add notes, or extend the model — save to update the `.mdj` in place.

### Regenerating `.mdj` from script

If you change the generator logic:

```bash
node uml/scripts/build-mdj.mjs
```

This overwrites all four `.mdj` files with fresh model elements **and** diagram views (class/use-case diagrams with layout).

## Related docs

- [`../AGENTS.md`](../AGENTS.md) — agent handoff & phase tracker
- [`../PROMPT-backend-full.md`](../PROMPT-backend-full.md) — backend architecture guide
