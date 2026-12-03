# Data Model: 004 — University Textbook Course Mapping

**Spec ID:** `SPEC-004`

```mermaid
erDiagram
    courses ||--o{ course_books : "has (1:N)"
    books ||--o{ course_books : "assigned to (1:N)"

    courses {
        integer id PK
        text course_code UK
        text course_name
        text department
        text instructor
        text term
    }

    course_books {
        integer course_id PK, FK
        integer book_id PK, FK
        integer required
    }

    books {
        integer id PK
        text title
        text author
        integer price_cents
        integer stock
    }
```
