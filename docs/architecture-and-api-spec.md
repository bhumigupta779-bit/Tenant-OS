# TenantOS — System Architecture & API Contract (Weeks 1–2)

## 1. Repository Folder Structure
- `server/` — Node.js + Express + Mongoose backend
- `client/` — React + Vite frontend
- `docs/` — Shared architecture and API specifications

## 2. Master Database Schema (`MasterTenant`)
- `name`: String (Company display name)
- `subdomain`: String, unique, lowercase (e.g., `companya`)
- `dbUri`: String (Isolated MongoDB connection URI per tenant)
- `branding`: `{ primaryColor: String, logoUrl: String }`

## 3. Core Weeks 1–2 Endpoints
- `GET /api/tenant/config` — Resolves tenant branding from `Host` subdomain
- `POST /api/auth/login` — Authenticates user against tenant-isolated DB and issues JWT with `tenantId`
- `GET /api/workspace/data` — Protected route verifying JWT `tenantId` matches request subdomain