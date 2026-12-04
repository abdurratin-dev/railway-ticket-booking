# Business modules

Scaffold stage: **no business features implemented yet.** This directory holds
one folder per feature module, following the enforced layering in
`docs/architecture.md` §5:

```
modules/<name>/
├── <name>.route.ts        # path + middleware only — ZERO logic
├── <name>.controller.ts   # parse HTTP (params/body), call exactly one service,
│                          #   build the { success, message, data } envelope
├── <name>.service.ts      # ALL business rules; the only layer that talks to models
├── <name>.model.ts        # Mongoose schema (source of docs/database-schema.md)
├── <name>.interface.ts    # module DTOs / types
└── <name>.validation.ts   # hand-rolled input validators (NO Zod — project rule)
```

Planned modules: `auth/`, `users/`, `branches/`, `parcels/`, `payments/`,
`tracking/`.

`health/` already exists as the working reference implementation of the
route → controller → service split (it needs no model).

Rules that apply when the first real module lands:

- Controllers never query the database — they call a service.
- Services throw `AppError` subclasses (`src/types/errors.ts`); the global
  error handler formats the response.
- Route files register their router in `src/routes/index.ts`.
