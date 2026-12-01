# ARC-1 — System Architecture Overview

## 1.1 Style

**Modular monolith backend (Express) + Next.js frontend, single MongoDB database.** No microservices: demo scale (A-08) does not justify distributed complexity. Modules are separated at the code level so a service can be extracted later if needed (ARC-8).

## 1.2 System Context (C4 Level 1)

```mermaid
flowchart LR
    subgraph Actors
        C[Customer]
        A[Admin]
        S[Ticket Checker / Staff]
    end

    subgraph External
        SSL[SSLCOMMERZ Gateway<br/>payments - sandbox]
    end

    subgraph System
        W[Railway Booking System<br/>Next.js + Express + MongoDB]
    end

    C -->|browse, book, pay, cancel| W
    A -->|manage catalog, bookings, users| W
    S -->|validate QR / PNR| W
    W -->|initiate payment session| SSL
    SSL -->|return URL redirect + IPN callback| W
```

## 1.3 Container View (C4 Level 2)

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI["Next.js App (React, Tailwind CSS)<br/>- Search / booking UI<br/>- Customer portal<br/>- Admin dashboard<br/>- Staff validation screen<br/>- Server Components for public pages"]
    end

    subgraph Server["Backend (Node.js + Express, TypeScript)"]
        API["REST API - /api/v1<br/>- Route layer: parse + validate<br/>- Service layer: business logic<br/>- Repository layer: data access<br/>- Middleware: auth, RBAC, errors, rate-limit"]
        JOBS["Background workers (in-process)<br/>- Hold expiry sweep<br/>- Payment status reconciliation"]
    end

    subgraph Data["MongoDB"]
        DB[("Collections:<br/>users, trains, schedules,<br/>seatInventory, bookings,<br/>payments, ticketInspections")]
    end

    subgraph ThirdParty["Third parties"]
        SSL[("SSLCOMMERZ<br/>gateway + validator API")]
        QR[QR encoding<br/>(library - ARC-7)]
        FUT["Future: email/SMS (Q-08)"]
    end

    UI -->|"HTTPS JSON (fetch, server-side proxy)"| API
    API --> DB
    JOBS --> DB
    API <-->|"session init, validation, IPN"| SSL
    API --> QR
    API -.-> FUT
```

### Key boundaries

1. **Browser never talks to MongoDB.** All data access goes through the Express API (AGENTS.md §4).
2. **Next.js talks to the API only** via a single typed client module (ARC-2 §2.3) — no scattered `fetch` calls.
3. **All writes pass through the service layer**; routes stay thin (validation + orchestration only).
4. **SSLCOMMERZ is reached only from the server** (store credentials never leave the backend).
5. **Background work (hold expiry, reconciliation) runs in the backend process**, not in route handlers.

## 1.4 Request path (happy path, layered)

```mermaid
flowchart LR
    R["HTTP request"] --> M1["Middleware<br/>helmet / cors / rate-limit"]
    M1 --> M2["Auth middleware<br/>(if protected)"]
    M2 --> V["Route + schema validation<br/>(Zod - pending D6)"]
    V --> SVC["Service layer<br/>business rules"]
    SVC --> REPO["Repository layer<br/>Mongoose queries"]
    REPO --> DB[(MongoDB)]
    DB --> REPO --> SVC --> H["Response mapper<br/>(DTO)"]
    H --> ERR{{"on failure:<br/>error middleware"}} --> E["JSON error envelope"]
```

## 1.5 Deployment topology (demo)

| Environment        | Frontend                      | Backend                                        | DB                | Notes                                           |
| ------------------ | ----------------------------- | ---------------------------------------------- | ----------------- | ----------------------------------------------- |
| Local dev          | `next dev`                    | `tsx watch` / `nodemon`                        | Local or Atlas M0 | `.env` per AGENTS.md §9                         |
| Demo deploy ⏳     | Vercel or static `next build` | Single Node process (Render/Railway/Fly — D12) | MongoDB Atlas     | One origin preferred; CORS allowlist if split   |
| Scale-out (future) | CDN caching                   | Multiple stateless API replicas + LB           | Atlas replica set | Requires externalizing hold-expiry jobs (ARC-8) |

**Session/state rule:** the API must be **stateless** (JWT, no server sessions) so multiple replicas work later — this constrains the auth decision (ARC-3, D4).

## 1.6 Technology responsibilities

| Technology                      | Responsibility                                                                 | Not responsible for                |
| ------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------- |
| Next.js (App Router, `src/app`) | Rendering, routing, UI state, SEO for public pages, BFF-style typed API client | Business rules, direct DB access   |
| Tailwind CSS                    | All styling (AGENTS.md §4)                                                     | —                                  |
| Express                         | REST API, validation, auth, business logic, payment integration                | UI rendering                       |
| MongoDB + Mongoose              | Persistence, indexes, transactions/conditional updates for seat locks          | Business decisions                 |
| SSLCOMMERZ                      | Payment acquisition, sandbox testing, IPN/validation callbacks                 | Booking state (our system owns it) |
