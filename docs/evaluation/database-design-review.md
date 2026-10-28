# EC4307 database design review

Evaluation date: 29 October 2026. This is an implementation review, not a production Atlas inspection. All destructive verification uses a localhost disposable database. The production `medibook` database must not be used for these tests.

## Actual entities and data types

All ten Mongoose models use MongoDB ObjectId `_id` values and `createdAt`/`updatedAt` timestamps. The source of truth is [backend/models](../../backend/models).

| Collection/model | Important implemented attributes | References |
| --- | --- | --- |
| User | unique normalized email, name, bcrypt password hash, role, active/verified flags, tokenVersion, optional phone/profile/avatar, hidden reset hash and expiry | none |
| Doctor | specialty, numeric consultation fee, professional profile, availability flag, embedded education/history/bank details | required User |
| Availability | one weekly document with seven embedded day/enabled/start/end entries | required, unique Doctor |
| Appointment | ISO date string, normalized half-hour time string, type/status enums, fee snapshot, embedded reschedule history and temporary booking coordination | required patient User and Doctor; optional fee-snapshot User; reschedule audit User |
| DoctorLeave | ISO start/end date strings, reason, status, admin note and review audit | required Doctor; optional reviewing User |
| MedicalRecord | title/type/date, clinical text, embedded medication and attachment arrays, privacy and soft-deletion fields | required patient User; optional Doctor and Appointment |
| Payment | integer minor-unit amount, recorded currency, method/status, receipt/refund audit and idempotency metadata | required Appointment, Doctor, patient User and recorder User; optional refund User |
| Payout | numeric two-decimal amount, currency/status, bank snapshot, provider confirmation metadata | required Doctor, doctor User and processing User |
| Message | sender display name, subject/body, read flag | required recipient User |
| ContactMessage | visitor name/email, subject/message, processing status | standalone; visitor email is not a User foreign key |

New consultation charges use LKR. Historical USD and LKR ledger entries must retain their original currency and amount. Grouped reports are not exchange-rate conversions. Bank transfers are not connected: payout creation records a pending request and reserves the corresponding currency balance.

## ER diagram derived from the schemas

`FK` below means a Mongoose ObjectId reference, not a database-enforced SQL foreign key. Embedded arrays are attributes, not invented collections.

```mermaid
erDiagram
  USER ||--o{ DOCTOR : profile_reference
  DOCTOR ||--o| AVAILABILITY : weekly_schedule
  USER ||--o{ APPOINTMENT : patient
  DOCTOR ||--o{ APPOINTMENT : consultation
  DOCTOR ||--o{ DOCTOR_LEAVE : requests
  USER |o--o{ DOCTOR_LEAVE : reviews
  USER ||--o{ MEDICAL_RECORD : patient
  DOCTOR |o--o{ MEDICAL_RECORD : clinician
  APPOINTMENT |o--o{ MEDICAL_RECORD : linked_visit
  APPOINTMENT ||--o{ PAYMENT : receipt_history
  DOCTOR ||--o{ PAYMENT : earnings
  USER ||--o{ PAYMENT : patient_and_recorder
  USER |o--o{ PAYMENT : refund_audit
  DOCTOR ||--o{ PAYOUT : salary_requests
  USER ||--o{ PAYOUT : doctor_and_processor
  USER ||--o{ MESSAGE : recipient
  USER {
    ObjectId _id PK
    string email UK
    string password_hash
    string role
    boolean isActive
    number tokenVersion
  }
  DOCTOR {
    ObjectId _id PK
    ObjectId user FK
    string specialty
    number fee
    boolean available
    object bankDetails
  }
  AVAILABILITY {
    ObjectId _id PK
    ObjectId doctor FK,UK
    object_array schedule
  }
  APPOINTMENT {
    ObjectId _id PK
    ObjectId patient FK
    ObjectId doctor FK
    string date
    string time
    string status
    number feeAtBooking
    object_array rescheduleHistory
  }
  DOCTOR_LEAVE {
    ObjectId _id PK
    ObjectId doctor FK
    ObjectId reviewedBy FK
    string startDate
    string endDate
    string status
  }
  MEDICAL_RECORD {
    ObjectId _id PK
    ObjectId patient FK
    ObjectId doctor FK
    ObjectId appointment FK
    string type
    string date
    boolean isPrivate
    date deletedAt
    object_array attachments
  }
  PAYMENT {
    ObjectId _id PK
    ObjectId appointment FK
    ObjectId doctor FK
    ObjectId patient FK
    ObjectId recordedBy FK
    ObjectId refundedBy FK
    integer amountMinor
    string currency
    string status
  }
  PAYOUT {
    ObjectId _id PK
    ObjectId doctor FK
    ObjectId doctorUser FK
    ObjectId processedBy FK
    number amount
    string currency
    string status
  }
  MESSAGE {
    ObjectId _id PK
    ObjectId recipient FK
    string subject
    boolean read
  }
  CONTACT_MESSAGE {
    ObjectId _id PK
    string name
    string email
    string subject
    string message
    string status
  }
```

The two User roles on Payment (patient and recorder) and Payout (doctor account and processor) are distinct reference fields; a single line groups them for legibility. Reschedule audit and fee-snapshot User references are embedded/optional audit links omitted from the drawing, listed in the table above.

## Integrity and cardinality qualifications

1. `User.email` and `Availability.doctor` have unique constraints. Availability is zero-or-one stored weekly document per doctor. An absent document produces a default schedule in the API; default UI rows do not prove that a document exists.
2. The application intends one Doctor profile per doctor account, but `Doctor.user` is not unique. The diagram therefore does not falsely claim a database-enforced one-to-one relationship. Audit duplicates before proposing a separate unique-index migration.
3. The Appointment partial unique index on doctor/date/time covers pending and confirmed bookings. Completed/cancelled history is retained without reserving the slot.
4. Payment history is one-to-many per appointment: refunded receipts may remain. Partial unique indexes prevent two received receipts, repeated automatic credits, and reused recorder/idempotency keys.
5. Payout's partial unique index allows one pending/processing request per doctor. Only verified provider confirmations count as transferred; historical unsupported completion claims remain unverified/reserved.
6. Mongoose references do not automatically enforce foreign keys or cascade deletion. Role, ownership, eligibility and relationship checks are implemented in route logic. Account deactivation and clinical soft deletion deliberately preserve history.
7. ContactMessage has no referenced dependants. The evaluation's physical delete removes only this standalone support document. It must not be described as deleting a patient, appointment or medical/financial record.

## Remaining design limitations

Multi-document doctor onboarding is not a MongoDB transaction. A storage failure between User/Doctor/Availability writes could leave partial setup; this is a design risk, not a reproduced normal-workflow failure. Large list endpoints are not generally paginated, and inline report attachments increase document size. Production roles, Atlas IP restrictions, backup policies and actual indexes were not inspected during this local evaluation.

Do not alter a working schema to make the drawing look cleaner, run a destructive production migration, or relabel financial records at startup. See [CRUD evidence](crud-verification.md) and [fix record](evaluation-bug-fixes.md).
