# ShafaPlus — Smart Online Pharmacy & Clinical Telehealth API

[![CI Pipeline](https://github.com/AmirhosseinAlilu/shafaplus/actions/workflows/ci.yml/badge.svg)](https://github.com/AmirhosseinAlilu/shafaplus/actions/workflows/ci.yml)
[![PHP Version](https://img.shields.io/badge/PHP-8.4%2B-777BB4?style=flat&logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-12.x-FF2D20?style=flat&logo=laravel&logoColor=white)](https://laravel.com/)
[![Sanctum](https://img.shields.io/badge/Auth-Laravel%20Sanctum-orange?style=flat)](https://laravel.com/docs/sanctum)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

---

## Executive Overview

**ShafaPlus** is a production-grade, enterprise-ready **Laravel 12 RESTful API** engineered for digital pharmacy fulfillment and clinical telehealth platforms. It demonstrates high-integrity backend patterns including **Database-Level Pessimistic Concurrency Locking**, **Deterministic Prescription State Machines**, **Real-Time Drug-Drug Interaction Screening (DDIE)**, **Private Medical Storage**, and **OWASP-Hardened RBAC**.

---

## System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Client Layer (React 19 + TypeScript)"]
        User["Patient / Portfolio Reviewer"]
        Pharmacist["Verified Clinical Pharmacist"]
        Switcher["Live Demo Switcher (/auth/demo-switch/{role})"]
    end

    subgraph ApiGateway["API Gateway & Security Layer"]
        Headers["OWASP SecurityHeaders Middleware"]
        RateLimit["Multi-Tier Rate Limiter (5-60 rpm)"]
        Sanctum["Laravel Sanctum Bearer Auth"]
        RBAC["EnsureUserHasRole + Verification Gate"]
    end

    subgraph ServiceLayer["Domain Service Layer"]
        AuthService["AuthService (RBAC, Password Reset, Token Revocation)"]
        PrescriptionService["PrescriptionService (State Machine & Atomic Checkout)"]
        ConsultationService["ConsultationService (5-Min Pessimistic Concurrency Hold)"]
        DrugService["DrugService (Cache-Aside & Pairwise Interaction Matrix)"]
        BackupService["BackupService (Zip Archive + SHA-256 Manifest)"]
    end

    subgraph StorageLayer["Persistence & Telemetry"]
        DB[(Relational DB / SQLite / MySQL)]
        PrivateDisk["Private Local Disk (Protected Rx Scans)"]
        Queue["Async Queue Jobs (Notifications)"]
        AuditLog["Security Audit Channel (90-Day Daily Log)"]
    end

    User --> Headers
    Pharmacist --> Headers
    Switcher --> Headers
    Headers --> RateLimit --> Sanctum --> RBAC
    RBAC --> AuthService
    RBAC --> PrescriptionService
    RBAC --> ConsultationService
    RBAC --> DrugService
    PrescriptionService --> DB
    PrescriptionService --> PrivateDisk
    PrescriptionService --> Queue
    ConsultationService -->|SELECT FOR UPDATE| DB
    AuthService --> AuditLog
```

---

## Key Engineering & Security Highlights

### 1. Multi-Step Prescription State Machine
- **Deterministic Transitions:**
  $$\text{PENDING\_REVIEW} \longrightarrow \text{AWAITING\_PATIENT\_APPROVAL} \longrightarrow \text{APPROVED\_FOR\_PAYMENT} \longrightarrow \text{PAID\_AND\_PROCESSING}$$
- **Pharmacist Therapeutic Substitution:** When a prescribed brand drug is out of stock, verified pharmacists propose FDA AB-rated equivalents with clinical notes. Payment stays strictly locked until the patient records consent.
- **Atomic Stock Deduction:** Checkout wraps inventory deductions inside `DB::transaction()` with row-level `lockForUpdate()`, preventing overselling and negative balances.

### 2. Conflict-Free Consultation Booking (`lockForUpdate()`)
- **Race-Condition Prevention:** Acquiring a slot holds a 5-minute lease (`locked_until = now()->addMinutes(5)`). Concurrent hold requests return HTTP `409 Conflict` with clear feedback.
- **Dynamic Lock Expiry:** Expired holds are automatically treated as `available` in real time without cron sweeps.

### 3. Drug-Drug Interaction Engine (DDIE)
- **Pairwise Screening:** Evaluates cart and prescription medications pairwise against `drug_interactions` (e.g., Warfarin + Aspirin), classifying `high` vs `moderate` risks with actionable pharmacist recommendations.
- **Cache-Aside Catalog:** Paginated and filtered drug listings leverage `Cache::remember` for low-latency lookups, with parameterized LIKE wildcard escaping.

### 4. Production Security Hardening
- **Pharmacist Verification Gate:** Newly registered practitioners require admin license verification (`is_verified = true`) before accessing clinical queues.
- **Private Encrypted-Ready Storage:** Uploaded prescription scans (`JPG/PNG/WEBP/PDF`) undergo MIME + magic-byte signature validation and are stored on a private disk accessible strictly via owner/pharmacist-authorized download routes.
- **Hardened Demo Switcher:** Never exposes `admin` tokens and is unconditionally disabled when `APP_ENV=production`.
- **Automated Backups & Audit Telemetry:** Daily scheduled backups (`php artisan backup:run`) with SHA-256 verification (`php artisan backup:restore --verify-only`) and dedicated security audit logs (`storage/logs/security-*.log`).

---

## Quick Start & Installation

### Prerequisites
- PHP 8.4+ (`pdo_sqlite`, `zip`, `bcmath`, `mbstring`, `intl`)
- Composer 2.x

### Setup
```bash
git clone https://github.com/AmirhosseinAlilu/shafaplus.git
cd shafaplus/pharmacy-backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```

The REST API will be served at `http://127.0.0.1:8000/api/v1`.

---

## Demo Accounts (Local Evaluation)

| Role | Name | Email | Password | Demo Quick-Switch |
| :--- | :--- | :--- | :--- | :--- |
| **Patient** | Alex Morgan | `patient@shafaplus.ir` | `password123` | `GET /api/v1/auth/demo-switch/patient` |
| **Pharmacist** | Dr. Sarah Mitchell, PharmD | `pharmacist@shafaplus.ir` | `password123` | `GET /api/v1/auth/demo-switch/pharmacist` |
| **Admin** | System Administrator | `admin@shafaplus.ir` | `password123` | *Standard login only* |

---

## API Endpoint Reference

### Authentication & Identity
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/auth/demo-switch/{role}` | Local Only | Issue Sanctum token for `patient` or `pharmacist` |
| `POST` | `/api/v1/auth/register` | Public | Role-based sign up (`patient` instant; `pharmacist` pending verification) |
| `POST` | `/api/v1/auth/login` | Public | Email/password login (rate-limited: 5 rpm) |
| `POST` | `/api/v1/auth/forgot-password` | Public | Issue hashed 60-min password reset token |
| `POST` | `/api/v1/auth/reset-password` | Public | Reset password and revoke all prior sessions |
| `GET` | `/api/v1/auth/me` | Bearer | Retrieve authenticated profile |
| `POST` | `/api/v1/auth/logout` | Bearer | Revoke current access token |
| `POST` | `/api/v1/auth/logout-all` | Bearer | Revoke all tokens across devices |

### OTC Store & Drug Interactions
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/drugs` | Public | Cached, paginated, filterable drug catalog |
| `GET` | `/api/v1/drugs/categories` | Public | Unique drug categories |
| `GET` | `/api/v1/drugs/{id}` | Public | Single drug details & known interactions |
| `POST` | `/api/v1/cart/check-interactions` | Public | Pairwise interaction risk analysis |

### Prescription State Machine & Private Files
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/prescriptions` | Patient | Submit prescription (`pending_review`) |
| `GET` | `/api/v1/prescriptions` | Patient | List authenticated patient's prescriptions |
| `POST` | `/api/v1/prescriptions/upload-image` | Patient | Upload Rx scan (`JPG/PNG/WEBP/PDF`) to private disk |
| `GET` | `/api/v1/prescriptions/files/{ownerId}/{filename}` | Owner/Staff | Authorized private file streaming |
| `GET` | `/api/v1/prescriptions/{id}` | Owner/Staff | Retrieve prescription details |
| `GET` | `/api/v1/pharmacist/prescriptions` | Pharmacist | Clinical review queue |
| `POST` | `/api/v1/pharmacist/prescriptions/{id}/review` | Pharmacist | Mark stock & attach bioequivalent substitutes |
| `POST` | `/api/v1/prescriptions/{id}/resolve-alternatives` | Patient | Approve/reject substitutions |
| `POST` | `/api/v1/prescriptions/{id}/checkout` | Patient | Atomic checkout & inventory deduction |

### Conflict-Free Consultations
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/consultations/slots` | Public | Slots with dynamic expired lock recovery |
| `POST` | `/api/v1/consultations/slots/{id}/hold` | Bearer | Acquire 5-minute lock (`409` on contention) |
| `POST` | `/api/v1/consultations/slots/{id}/confirm` | Bearer | Confirm appointment within lease window |
| `GET` | `/api/v1/consultations/my` | Bearer | List user consultations |

### Administration & Backups
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/pharmacists/pending` | Admin | List pharmacists awaiting license verification |
| `POST` | `/api/v1/admin/pharmacists/{id}/verify` | Admin | Verify license & activate pharmacist |
| `POST` | `/api/v1/admin/pharmacists/{id}/reject` | Admin | Suspend pharmacist & revoke tokens |
| `GET` | `/api/v1/admin/backups` | Admin | List SHA-256 verified backup archives |
| `POST` | `/api/v1/admin/backups/run` | Admin | Trigger immediate encrypted-ready backup |

---

## Automated Testing & Verification

```bash
php artisan test
composer audit
php artisan backup:run
php artisan backup:restore --verify-only
```

Includes **42 feature tests (184 assertions)** verifying RBAC isolation, pharmacist verification gates, private file IDOR protection, pessimistic slot locking (`409 Conflict`), atomic checkout, interaction screening, SHA-256 backup tampering detection, and security telemetry.

---

## Postman Collection
Import `postman_collection.json` directly into Postman to test all endpoints with pre-configured environment variables (`baseUrl`, `token`) and sample payloads.
