# Security Policy

## Architectural Security Controls

- **BFF Cookie Pattern (§8.2, §8.3)**: Session tokens are stored in HMAC-SHA256 signed `HttpOnly; SameSite=Lax` cookies (`ps_session`). Browser JS never holds raw JWTs.
- **Mandatory MFA**: `ADMIN`, `FINANCE`, and `COMPLIANCE` roles require `mfaVerified=true`.
- **Multi-Tenant Isolation (`PLT-05`)**: Defence-in-depth using EF Core `OrgIsolation` query filters **and** PostgreSQL Row-Level Security (`SET LOCAL app.org_id`).
- **Idempotency (`PLT-04`)**: Mutating endpoints enforce `Idempotency-Key` with a 24-hour replay window and payload hash verification.
- **Webhook Verification (`PAY-03`)**: Razorpay and Stripe webhooks are verified using constant-time HMAC-SHA256 (`CryptographicOperations.FixedTimeEquals`) and deduplicated.

## Reporting a Vulnerability

Please report security issues privately to the repository owner rather than opening a public GitHub issue.
