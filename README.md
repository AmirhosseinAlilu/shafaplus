# ShafaPlus — Smart Online Pharmacy & Clinical Telehealth Platform

[![CI Pipeline](https://github.com/AmirhosseinAlilu/shafaplus/actions/workflows/ci.yml/badge.svg)](https://github.com/AmirhosseinAlilu/shafaplus/actions/workflows/ci.yml)
[![PHP Version](https://img.shields.io/badge/PHP-8.4%2B-777BB4?style=flat&logo=php&logoColor=white)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-12.x-FF2D20?style=flat&logo=laravel&logoColor=white)](https://laravel.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat)](LICENSE)

An enterprise-grade full-stack healthcare platform combining a **React 19 + TypeScript + Tailwind CSS** clinical frontend with an **OWASP-hardened Laravel 12 REST API** backend.

Built to solve real-world healthcare engineering challenges: **deterministic prescription state machines**, **database pessimistic concurrency locking (`lockForUpdate()`)**, **real-time drug-drug interaction screening (DDIE)**, **role-isolated portals**, and **SHA-256 verified backups**.

---

## Business Value

- **Eliminate Double-Booked Consultations:** Database-level pessimistic slot holds prevent concurrent patients from booking the same clinician slot (`409 Conflict` guard).
- **Prevent Unsafe OTC Combinations:** Pairwise drug-drug interaction screening catches contraindications against active patient prescriptions before checkout.
- **Compliance & Role Isolation:** Pharmacists require verified admin licensing before gaining portal access, and prescription scans stay on private non-public storage.

---

## Screenshots

| Role-Isolated Clinical Landing | Patient E-Prescription Portal | OTC Store & Interaction Engine |
| :---: | :---: | :---: |
| ![Landing Overview](docs/screenshots/landing-overview.png) | ![Patient Portal](docs/screenshots/patient-portal.png) | ![OTC Store & DDIE](docs/screenshots/otc-ddie-store.png) |

---

## Core Modules & Engineering Highlights

1. **Multi-Step E-Prescription Workflow**
   - Role-separated **Patient Portal** (e-Rx intake, substitution consent, itemized insurance breakdown, sandbox checkout) and **Clinical Pharmacist Workbench** (stock verification, FDA AB-rated generic substitution recommendations, clinical rationale notes).
   - Strict payment barrier enforces patient consent before stock can be atomically deducted.
2. **Conflict-Free Telehealth Consultation Booking**
   - 15-minute video/audio consultations protected by 5-minute database-level **pessimistic locks**.
   - Concurrent hold attempts return HTTP `409 Conflict`, and expired holds recover dynamically without cron sweeps.
3. **Smart OTC Store & Drug-Drug Interaction Engine (DDIE)**
   - Cross-checks OTC supplements in the shopping cart against active prescription medications pairwise (e.g., `Warfarin + Aspirin`, `Aspirin + Ginkgo Biloba`, `Ibuprofen + Aspirin`), blocking unsafe checkouts without explicit confirmation.
4. **Role Isolation & OWASP Security Hardening**
   - Unauthenticated visitors see a dedicated platform overview landing page—zero clinical or patient workspace views leak pre-login.
   - Newly registered pharmacists require **Admin license verification** before receiving API tokens or portal access.
   - Private non-public disk storage for uploaded prescription scans (`JPG/PNG/WEBP/PDF`) with MIME + magic-byte signature validation and owner/clinician-only streaming.
   - Security audit logging (`storage/logs/security-*.log`), multi-tier rate limiting (`5-60 rpm`), strict CSP/HSTS headers, password reset token revocation, and SHA-256 verified Zip backups.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend (`pharmacy-backend/`):** PHP 8.4+, Laravel 12, Laravel Sanctum, SQLite / MySQL, Service Layer Architecture, FormRequest Validation, API Resources
- **Testing & CI:** 42 Laravel Feature Tests (184 assertions) + Frontend Unit Tests + GitHub Actions CI

---

## Quick Start

### 1. Start the Laravel Backend API (`pharmacy-backend/`)
```bash
cd pharmacy-backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```
API base URL: `http://127.0.0.1:8000/api/v1`

See [`pharmacy-backend/README.md`](pharmacy-backend/README.md) for the complete API Reference, Mermaid architecture diagram, and Postman collection (`postman_collection.json`).

### 2. Start the React Frontend
```bash
npm install
npm run dev
```
App URL: `http://localhost:3000`

### 3. Run Automated Tests
```bash
# Backend security, concurrency & workflow tests (42 passed)
cd pharmacy-backend && php artisan test

# Frontend domain logic unit tests & typecheck
npm test
npm run lint
npm run build
```

---

## Author & License

**Amirhossein Alilu** — Full-Stack Software Engineer ([GitHub](https://github.com/AmirhosseinAlilu))  
Licensed under the [MIT License](LICENSE).
