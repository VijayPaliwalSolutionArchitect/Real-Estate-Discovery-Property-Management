# Deploying PropSphere AI to a Linux VPS

Target environment: **Ubuntu 24.04 LTS** (4+ vCPU, 8+ GB RAM recommended if running Postgres + OpenSearch + Next.js + .NET 10 + Python AI sidecar on a single node).

## 1. Server Preparation

```bash
sudo apt update && sudo apt upgrade -y
# Install Docker & Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Caddy (automatic HTTPS via Let's Encrypt)
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.asc' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```

## 2. Clone & Configure Production `.env`

```bash
git clone https://github.com/VijayPaliwalSolutionArchitect/Real-Estate-Discovery-Property-Management.git /opt/propsphere
cd /opt/propsphere
cp .env.example .env
```

Edit `/opt/propsphere/.env`:
- Set `DatabaseProvider=Postgres`
- Set strong passwords for `POSTGRES_PASSWORD`, `S3_SECRET_KEY`
- Generate a 32-byte hex secret for `BFF_SESSION_SECRET`:
  ```bash
  openssl rand -hex 32
  ```
- Set `WEBHOOK_SECRET_RAZORPAY` and `WEBHOOK_SECRET_STRIPE`
- Set `NEXT_PUBLIC_APP_URL=https://your-domain.com`

## 3. Start Stateful Infrastructure

```bash
docker compose -f infra/docker-compose.yml up -d
```
Verify PostgreSQL is healthy and migrations `001`–`006` have been applied.

## 4. Build & Run Services (Systemd or Containers)

### A. .NET 10 API (`port 5100`)
Install `.NET 10` runtime/SDK on Ubuntu, publish release binaries, and run via `systemd`:
```bash
cd /opt/propsphere/services/api
dotnet publish src/PropSphere.Api/PropSphere.Api.csproj -c Release -o /opt/propsphere/dist/api
```
Create `/etc/systemd/system/propsphere-api.service`:
```ini
[Unit]
Description=PropSphere .NET 10 API
After=network.target docker.service

[Service]
WorkingDirectory=/opt/propsphere/dist/api
EnvironmentFile=/opt/propsphere/.env
ExecStart=/usr/bin/dotnet PropSphere.Api.dll --urls http://127.0.0.1:5100
Restart=always

[Install]
WantedBy=multi-user.target
```

### B. Python AI Sidecar (`port 8001`)
```bash
cd /opt/propsphere/services/ai-sidecar
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```
Run `uvicorn app.main:app --host 127.0.0.1 --port 8001` under systemd (`propsphere-ai.service`).

### C. Next.js 16 Web + BFF (`port 3000`)
```bash
cd /opt/propsphere/apps/web
npm ci
npm run build
```
Run `npm run start -- -p 3000` under systemd (`propsphere-web.service`) with `NODE_ENV=production` and `EnvironmentFile=/opt/propsphere/.env`.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now propsphere-api propsphere-ai propsphere-web
```

## 5. Reverse Proxy & TLS (`/etc/caddy/Caddyfile`)

```caddy
your-domain.com {
    reverse_proxy 127.0.0.1:3000
}
```
```bash
sudo systemctl reload caddy
```

## 6. Backups & Monitoring

- Schedule daily `pg_dump` backups to off-server S3-compatible storage and test monthly restores (`PLT-09`).
- Never expose ports `5100`, `8001`, `5432`, `6379`, or `9200` publicly in your VPS firewall (`ufw allow 80,443/tcp`).

## 7. Latest Production Verification Notes (`2026-12-25`)
- **Frontend Assets & Map**: Ensure outbound HTTPS from client browsers to `*.basemaps.cartocdn.com` is permitted for Leaflet Dark/Voyager map tiles on `/search`, and `public/brand/logo.png` + `public/favicon.ico` are included in the build.
- **Health Check**: Verify `curl -fsS http://127.0.0.1:3000/api/bff/listings` and `curl -fsS http://127.0.0.1:5100/health` after `systemctl restart propsphere-web propsphere-api`.
