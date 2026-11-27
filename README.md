# AI SRE

OpSmith monitors HTTP services, shows reliability metrics and incidents, and uses an isolated patcher to propose fixes as GitHub pull requests.

| Directory | Role |
| --- | --- |
| `web/` | Next.js dashboard and account screens, port 3001 |
| `sre_anomaly/` | Express API, Better Auth, and BullMQ producer and worker, API port 3000 |
| `patcher-rag/` | Internal patcher with Chroma Cloud and Cerebras |
| `sre_anomaly/prometheus/` | Prometheus file discovery and Blackbox Exporter probe configuration |

Prometheus scrapes the exporter every 15 seconds. The API registers each service's `/health` URL. Redis backs the anomaly queue, and MongoDB stores service and incident data. Manual incident requests require the caller to own the service.

## Run with Docker Compose

1. Copy `.env.example` to `.env`. Supply a MongoDB replica-set URL (such as MongoDB Atlas), Chroma Cloud credentials, and a Cerebras API key. Generate separate `PATCHER_SECRET` and `BETTER_AUTH_SECRET` values with `openssl rand -hex 32`. For GitHub PR creation, use a token limited to the repositories and permissions needed.
2. Set `MONITORING_ALLOWED_ORIGINS` to a comma-separated list of origins controlled by the operator, such as `https://api.example.com,https://jobs.example.com:8443`. Include the scheme and non-default port. Production probes require an approved origin, including for services already registered. Probes do not follow redirects.
3. Initialize MongoDB indexes from the backend schema. With Bun installed, run:

   ```sh
   (cd sre_anomaly && bun install --frozen-lockfile && bun run db:push)
   ```

   Provide the same `DATABASE_URL` to this command through the environment or `sre_anomaly/.env`.
4. Start the stack with `docker compose up --build --wait --remove-orphans`. Open the [dashboard](http://localhost:3001) and check [API readiness](http://localhost:3000/health).

The patcher, Redis and Blackbox Exporter use the Compose network. Prometheus publishes its query UI on host loopback only. For hosted deployments, terminate TLS at a reverse proxy and keep direct API and dashboard ports behind the firewall. Set `NEXT_PUBLIC_URL` to the browser-visible frontend origin and `NEXT_PUBLIC_API_URL` and `BETTER_AUTH_URL` to the browser-visible API origin. Use HTTPS frontend and API hostnames on the same site so session cookies work. Changing the public API URL requires rebuilding the frontend. The frontend container serves the standalone Next.js build with Node.js.

Use the stack with trusted accounts. After provisioning accounts, set `DISABLE_SIGN_UP=true`. The patcher token is shared by the service. Restrict network egress independently of the configured origin list and review generated PRs before merging. The optional patcher health check probes an existing endpoint and does not run the proposed code. An incident marked resolved by the patcher indicates that a PR was created.

## Checks

Install locked dependencies with `bun install --frozen-lockfile` in each of the three application directories. Run `bun run db:generate` in each backend directory after install or a schema change. Run `bun run typecheck` in all three directories, `bun test` in `patcher-rag`, and `bun run lint` and `bun run build` in `web`.

## Deploy to EC2

The workflow builds all three images on pushes to `main` and on manual runs. It deploys to EC2 when the SSH secrets are configured. Configure `EC2_HOST`, `EC2_USERNAME`, and `EC2_SSH_KEY` in GitHub Actions and optionally `EC2_SSH_PORT`. Provision Docker Compose and `/home/ubuntu/AI_SRE/.env` on the host first. The workflow builds before replacing containers, checks readiness, and attempts to restore the previous checkout if startup fails.
