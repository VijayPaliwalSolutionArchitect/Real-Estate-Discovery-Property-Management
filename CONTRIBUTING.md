# Contributing to PropSphere AI

Thank you for contributing to PropSphere AI! Please follow these engineering and compliance standards:

## 1. Non-Negotiable Domain Guardrails
- **Property ≠ Listing**: Never merge physical `Property` identity with commercial `Listing` offers.
- **Fair Housing & Anti-Steering (`TRUST-05`, `AI-06`)**: Protected characteristics must never be filterable, rankable, or inferable.
- **Client Money Segregation (`DEP-01`)**: Tenant deposits must never route to operating accounts.
- **No Raw Aadhaar (`CMP-06`)**: Store only DigiLocker/OKYC token references.
- **Double-Entry Ledger (`ACC-01`)**: All ledger journals must balance to zero (`Sum(Debit - Credit) == 0`).

## 2. Pull Request Checklist
1. **`.NET 10`**: `cd services/api && dotnet test` passes with zero warnings (`TreatWarningsAsErrors=true`).
2. **`Next.js 16`**: `cd apps/web && npm run typecheck && npm run lint && npm test && npm run build` passes.
3. **`Python AI Sidecar`**: `cd services/ai-sidecar && python -m unittest discover -s tests -v` passes.
4. **`Playwright E2E & Axe`**: `cd apps/web && npm run test:e2e` passes with zero critical WCAG violations.
