# SRS-1 — Project Overview and Objectives

## 1.1 Purpose

This document specifies the requirements for a **demo Railway Ticket Booking System**: a full-stack web platform where customers search trains, select seats, book tickets, receive e-tickets with QR codes, and cancel bookings; staff validate tickets; and administrators manage the railway catalog and bookings.

This is a **demo product**. Real payments, real identity verification, and production railway integration are out of scope for the MVP (see SRS-7).

## 1.2 Product Scope

In scope:

- Train and schedule catalog, search, and availability.
- Seat selection, passenger details, booking lifecycle.
- Simulated cash payment (demo) with a future-ready seam for online payment.
- e-ticket generation with QR code; cancellation flow.
- Admin management of trains, schedules, bookings, and users.
- Ticket checker / staff ticket validation.

Out of scope (MVP):

- Real payment gateway integration (provider undecided — Q-05).
- SMS/email delivery of tickets (delivery channel undecided — Q-08).
- Real-time seat maps from a railway authority, multi-currency, refunds to real instruments.

## 1.3 Objectives

| #   | Objective                                                              | Success signal                                                                 |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| O-1 | Enable a customer to go from search to confirmed ticket in one session | Bookable in ≤ 5 user actions after search results                              |
| O-2 | Prevent double-booking of seats                                        | Zero overlapping confirmed bookings for the same seat/ trip (BR-006)           |
| O-3 | Make tickets verifiable by staff                                       | Staff can validate a ticket offline-capable QR/PNR in < 5 s                    |
| O-4 | Keep the demo honest about payments                                    | Cash flow is clearly simulated; online payment is a documented extension point |
| O-5 | Admin can operate the catalog without code changes                     | Trains/schedules/price config manageable through admin UI or API               |
| O-6 | Ship a maintainable, well-tested codebase                              | Typecheck, tests, and docs pass per AGENTS.md §7–§8                            |

## 1.4 Actors / User Roles

| Role                                     | Description                                                                 | Primary capabilities |
| ---------------------------------------- | --------------------------------------------------------------------------- | -------------------- |
| **Customer** (guest → registered — Q-03) | Searches, books, pays (simulated), views/cancels own tickets                | FR-001–FR-014        |
| **Admin**                                | Manages trains, schedules, pricing inputs, bookings, users, reports         | FR-020–FR-029        |
| **Ticket Checker / Staff**               | On-train or platform staff; validates e-tickets and marks inspection        | FR-030–FR-033        |
| **System**                               | Non-human actor: seat holds, QR generation, validation of state transitions | FR-015–FR-019        |

Role definitions, permission matrix, and whether one account may hold multiple roles are **unresolved** (Q-02).

## 1.5 Definitions

| Term                   | Meaning                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| Trip / Journey         | One scheduled run of a train on a date between origin and destination (naming unresolved — Q-11) |
| Seat                   | A bookable place on a trip, identified by coach + seat number                                    |
| PNR                    | Passenger Name Record; unique booking reference used for lookup and validation                   |
| Hold                   | A temporary reservation of a seat pending payment (duration undecided — Q-06)                    |
| e-ticket               | Digital ticket (HTML/PDF/page) containing PNR, passenger, trip, seat, QR code                    |
| Simulated cash payment | Demo flow that marks an order "paid" without a real money transfer                               |

## 1.6 References

- `/AGENTS.md` — engineering standards and open decisions (§11 D1–D14).
- Stack: Next.js + TypeScript + Tailwind CSS (frontend), Express.js + TypeScript (backend), MongoDB.
