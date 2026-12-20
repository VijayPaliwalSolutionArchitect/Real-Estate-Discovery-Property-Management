# How to Run PropSphere AI on Windows 11 & VS Code

## 1. Prerequisites (Windows 11)

- **.NET 10 SDK** (`10.0.x`):
  ```powershell
  winget install Microsoft.DotNet.SDK.10
  ```
  *Note: After installing, restart VS Code / Antigravity or any open PowerShell window so `C:\Program Files\dotnet` is on `PATH`.*
- **Node.js 22+ / 24+** (`npm` included).
- **Python 3.12+** (`pip` included).
- **Docker Desktop** *(optional — only needed if running PostgreSQL + PostGIS + Redis + OpenSearch; not required for SQLite mode)*.

## 2. Clone & Environment Setup

```powershell
git clone https://github.com/VijayPaliwalSolutionArchitect/Real-Estate-Discovery-Property-Management.git
cd Real-Estate-Discovery-Property-Management
Copy-Item .env.example .env
```

## 3. Running in Zero-Docker SQLite Mode (Fastest)

### Terminal 1 — .NET 10 API (`http://localhost:5100`)
```powershell
cd services/api
$env:DatabaseProvider = "Sqlite"
$env:SQLITE_PATH = "propsphere.dev.db"
dotnet run --project src/PropSphere.Api --urls http://localhost:5100
```
On startup, `Program.cs` calls `EnsureCreated()` and `DevSeedData.SeedIfEmptyAsync(db)`, creating `propsphere.dev.db` with sample India-first property/listing/plan/trust records.

### Terminal 2 — Next.js 16 Web + BFF (`http://localhost:3000`)
```powershell
cd apps/web
npm install
npm run dev
```
Open **http://localhost:3000** in your browser.

### Terminal 3 — Python AI Sidecar (`http://localhost:8001`)
```powershell
cd services/ai-sidecar
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

## 4. Using VS Code Tasks & Extensions

1. Open the repository root in VS Code.
2. Install recommended extensions from `.vscode/extensions.json` (`C# Dev Kit`, `Tailwind CSS`, `Playwright`, `Ruff`, `Prettier`).
3. Press `Ctrl+Shift+P` → **Tasks: Run Task**:
   - `api:test` — runs `dotnet test` (27 xUnit tests)
   - `web:dev` — starts Next.js dev server
   - `web:build` — builds Next.js production bundle
   - `ai:test` — runs AI sidecar unit tests
   - `infra:up` — starts Docker Compose stack

## 5. Running All Tests Locally

```powershell
# .NET 10 xUnit suite
cd services/api
dotnet test

# Next.js typecheck, ESLint, unit tests, and production build
cd ..\..\apps\web
npm run typecheck
npm run lint
npm test
npm run build

# Python AI sidecar tests
cd ..\..\services\ai-sidecar
python -m unittest discover -s tests -v
```
