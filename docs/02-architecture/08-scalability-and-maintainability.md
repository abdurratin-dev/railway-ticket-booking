# ARC-8 — Scalability and Maintainability

Target scale: demo (A-08: ≤ ~100 trains, ≤ ~10k bookings, ~50 concurrent users — NFR-001/004 ⏳ Q-21). Design choices keep a cheap path to 10–100× without re-architecture.

## 8.1 Scalability strategy

### Bottleneck order (expected) and mitigations

| Rank | Bottleneck                       | Mitigation now                                                                                        | Later (no rewrite)                                                  |
| ---- | -------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1    | Seat contention on popular trips | Single-document conditional updates (atomic, no locks held across requests); short holds (Q-06)       | Shard `seatInventory` by trip key                                   |
| 2    | Search queries                   | Indexes: schedules `(origin,destination,date)`, trains, bookings `(pnr)` unique, `(userId,createdAt)` | Precomputed availability snapshots, Redis cache of static schedules |
| 3    | API throughput                   | Stateless API (JWT) → horizontal replicas behind LB                                                   | Connection-pool sizing per replica                                  |
| 4    | Gateway latency/IPN bursts       | Fast ack + async processing of IPN side-effects                                                       | Queue (BullMQ/SQS) for reconciliation                               |
| 5    | Static assets                    | Next.js CDN caching for public pages                                                                  | —                                                                   |

```mermaid
flowchart LR
    subgraph Now["Now (demo)"]
        N1[Next.js] --> N2[1 API process] --> N3[(Atlas M0/M10)]
        N4[In-process jobs]
    end
    subgraph Later["Later - same codebase"]
        L1[CDN] --> L2[LB] --> L3["N stateless API replicas"]
        L4["Externalized job runner<br/>(single leader)"] --> L3
        L3 --> L5[(Atlas replica set<br/>+ sharding)]
    end
    Now -.->|"scale out: add replicas"| Later
```

### Scale-out prerequisites (must hold — designed-in)

1. **Stateless API** — no in-memory sessions/locks; token auth (ARC-3).
2. **Idempotent everything** — seat ops, payment IPN, expiry sweeps safe to run concurrently (ARC-4 P-2).
3. **Jobs are idempotent + leader-safe** — until an external scheduler exists, sweeps must tolerate multiple runners or run in a single designated instance (⚠️ R-6).
4. **Config via env** — replicas are interchangeable (AGENTS.md §9).

### MongoDB specifics

- Indexes documented per AGENTS.md §6; created in schema definitions, verified in tests.
- Seat atomicity: **single-document conditional update preferred** for demo (D9 proposal); transactions only if multi-doc invariant proves necessary (needs replica set — Atlas provides it).
- Avoid unbounded queries: paginate list endpoints (D8) and cap validation lookups.
- TTL option for expired holds considered **only after** Q-06/Q-23 decision (TTL indexes are background-lazy — may not meet UX timing alone).

## 8.2 Maintainability strategy

### Modularity (the core bet)

- **Vertical slices** (ARC-2): each feature module = routes + validators + services + repositories + models in one folder → one feature's code is findable in one place.
- **Contracts package** shared by FE/BE (B-3) → API changes break the build on both sides, not at runtime.
- **Layer discipline** (route → service → repo) → business rules testable without HTTP.
- **Adapter boundaries** (ARC-7) → swap payment/QR/notify providers without touching flows.

```mermaid
flowchart TB
    subgraph Quality["Quality gates (every phase, AGENTS.md §7)"]
        Q1["typecheck (strict TS)"] --> Q2["unit + integration tests"]
        Q2 --> Q3["lint/review"]
        Q3 --> Q4["docs updated (AGENTS.md §8)"]
    end
    Dev[feature work] --> Quality --> Merge[merge to main]
```

### Documentation living in-repo

| Artifact                | Purpose                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `AGENTS.md`             | engineering rules; updated on decision change (authoritative)      |
| `docs/01-requirements/` | SRS, open questions                                                |
| `docs/02-architecture/` | this set                                                           |
| `docs/adr/`             | one ADR per resolved architectural decision (start at scaffolding) |
| API doc (D13)           | endpoint reference generated/manual — TBD                          |

### Testing architecture (supports D7 choice)

| Layer                 | What                                       | How (no code yet)                        |
| --------------------- | ------------------------------------------ | ---------------------------------------- |
| Unit                  | services, fare calc, state machine, policy | pure functions, mocked repos             |
| Integration           | API routes w/ real validation + auth       | Supertest-style + in-memory/test MongoDB |
| Concurrency           | seat race (AC-008), duplicate IPN (EC-020) | parallel requests in test                |
| Contract              | FE↔BE DTO compatibility                    | shared Zod schemas (D6) tested directly  |
| E2E (optional, later) | search→book→pay→ticket                     | Playwright ⏳ not committed              |

## 8.3 Technical-debt guards

1. **No `any` / strict TS** (AGENTS.md §3) — type system catches contract drift.
2. **~300-line file cap** (AGENTS.md §2) — forces module splits.
3. **Decisions tracked, not guessed** — AGENTS.md §11 + SRS-9; every ⏳ in this folder is listed in ARC-9.
4. **Feature flags not needed for demo** — but payment method selection is config-driven (simulated cash always available; SSLCOMMERZ gated by env presence → graceful degrade, ties to Q-40).
5. **Dependency hygiene** — minimal deps, noted in phase plan (AGENTS.md §10).

## 8.4 Performance budgets (proposal, ⏳ Q-21)

- Search API p95 < 2s at demo scale; validation API p95 < 500ms (NFR-001/003).
- First Contentful Public < 2.5s on 4G for search page (demo nicety).
- No N+1 queries in list endpoints (repository-level review).
