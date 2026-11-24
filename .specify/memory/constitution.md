<!--
Sync Impact Report:
- Version change: 1.1.0 → 1.1.0 (re-applying/clarifying v1.1.0 amendment)
- List of modified principles:
    - I. Database integrity comes first (Updated rationale/description)
    - II. Every feature has testable acceptance criteria (Updated rationale/description)
    - III. Use normalized relational schemas (3NF) (Updated rationale/description)
    - IV. Use parameterized SQL only (Updated rationale/description)
    - V. All purchases are atomic; no overselling, no duplicate orders (Updated rationale/description)
- Added sections: None
- Removed sections: None
- Follow-up TODOs: None
-->
# Online Bookstore Constitution

## Core Principles

### I. Database integrity comes first
Database integrity is the primary constraint. We MUST enforce schema constraints, relational integrity, primary keys, and foreign keys at the database level. Application logic should never be the sole guardian of data correctness.

### II. Every feature has testable acceptance criteria
No feature or requirement is considered defined or ready for implementation until it has objective, testable acceptance criteria. These criteria serve as the definition of done and the basis for verification.

### III. Use normalized relational schemas (3NF)
All relational data models MUST adhere to Third Normal Form (3NF) principles to eliminate data redundancy, prevent anomalies, and ensure a clean, maintainable schema that reflects the domain accurately.

### IV. Use parameterized SQL only
To prevent SQL injection and ensure consistent query execution, all SQL interactions MUST use parameterized queries (prepared statements). Raw string concatenation for SQL queries is strictly prohibited.

### V. All purchases are atomic; no overselling, no duplicate orders
Transactional operations involving purchases and inventory MUST be atomic. We guarantee that stock is never oversold and orders are never duplicated through robust transaction management and idempotency checks.

### VI. AI-generated code is accepted only with real test evidence
Code and migrations generated or modified by AI must be proven by executing automated tests and running real local queries. Never fabricate test or execution logs.

### VII. Specifications are living documents; record every change
Every change discovered during testing or review must be formally recorded as a change entry and reflected back in the specification before being implemented.

### VIII. Never use real payment information
Use mock payment gateways, test credit cards, or simulated tokens. Real financial credentials or personal identifiable financial data are strictly forbidden.

## Operational & Architectural Governance

- **Runtime & Cloudflare Stack**: Cloudflare Workers, Cloudflare D1 (SQLite), Cloudflare Queues, Vectorize, and Supabase PostgreSQL.
- **Single-Writer Rule**:
  - `specs/` and `.specify/memory/`: Modified only upon student approval.
  - `src/`, `migrations/`, `tests/`: Modified only to fulfill approved tasks.
  - `docs/llm-wiki/raw/`: Read-only historical evidence.
  - `docs/llm-wiki/wiki/`: Managed per `docs/llm-wiki/WIKI-RULES.md`.
- **Secrets**: `.dev.vars` and sensitive tokens must remain git-ignored and never committed.

**Version**: 1.1.0 | **Ratified**: 2026-11-21 | **Project**: Online Bookstore Capstone | **Last Amended**: 2026-11-24
