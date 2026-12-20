# Changing Database from SQLite (Dev) to PostgreSQL (Production)

PropSphere AI uses `DatabaseProvider=Sqlite` for frictionless local development and **PostgreSQL 17+ (+ PostGIS + pgvector + Row-Level Security)** in staging/production.

## 1. Key Differences Between SQLite & PostgreSQL Modes

| Feature | `DatabaseProvider=Sqlite` (Dev) | `DatabaseProvider=Postgres` (Prod) |
|---|---|---|
| Spatial Geometry | Stored as `"lon,lat"` string via EF value converter | Native PostGIS `geography(Point, 4326)` + GiST index |
| Multi-Tenant Isolation | EF Core `OrgIsolation` query filter | EF Core filter **plus** PostgreSQL RLS (`set_config('app.org_id', ..., true)`) |
| Schema Creation | `db.Database.EnsureCreated()` | Versioned SQL migrations `infra/db/migrations/001`–`006` |
| Vector Search | Disabled | `pgvector` `vector(1536)` on `kb_chunk` |

## 2. Switching to PostgreSQL Locally (via Docker Compose)

1. Start Docker Desktop and launch the infrastructure stack:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d
   ```
   Wait until `propsphere-postgres` reports healthy:
   ```powershell
   docker ps
   ```
2. Note that `infra/docker-compose.yml` mounts `./db/migrations` to `/docker-entrypoint-initdb.d`, so on a fresh volume PostgreSQL automatically executes `001`–`006` in order.
   If you are connecting to an **existing** PostgreSQL instance, apply all 6 migrations manually in order:
   ```powershell
   psql "$env:DATABASE_URL" -f infra/db/migrations/001_phase1_core_schema.sql
   psql "$env:DATABASE_URL" -f infra/db/migrations/002_phase2_pms_core.sql
   psql "$env:DATABASE_URL" -f infra/db/migrations/003_phase3_4_trust_society.sql
   psql "$env:DATABASE_URL" -f infra/db/migrations/004_deals_finance_screening.sql
   psql "$env:DATABASE_URL" -f infra/db/migrations/005_inspections_owner_docs_acc.sql
   psql "$env:DATABASE_URL" -f infra/db/migrations/006_projects_valuation_shortlists.sql
   ```
3. Update `.env` (or environment variables):
   ```ini
   DatabaseProvider=Postgres
   DATABASE_URL=Host=localhost;Port=5432;Database=propsphere_db;Username=propsphere;Password=propsphere_dev_change_me
   ```
4. Start the `.NET 10` API without the SQLite override:
   ```powershell
   cd services/api
   $env:DatabaseProvider = "Postgres"
   dotnet run --project src/PropSphere.Api --urls http://localhost:5100
   ```

## 3. Verifying PostgreSQL RLS

Ensure the application DB user is **not** a PostgreSQL `SUPERUSER` (superusers bypass RLS by default). Create a dedicated least-privilege role for the API:

```sql
CREATE ROLE propsphere_app LOGIN PASSWORD 'strong_password';
GRANT USAGE ON SCHEMA public TO propsphere_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO propsphere_app;
```
