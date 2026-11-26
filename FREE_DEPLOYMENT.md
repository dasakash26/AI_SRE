# Free deployment and current limitations

The stack needs an always-on API, producer, worker, patcher, Redis, Prometheus, Blackbox Exporter, MongoDB and Chroma Cloud. The frontend alone does not provide monitoring. Free quotas and availability can change; check each provider before provisioning.

## Option 1: one Oracle Cloud Always Free VM

Use an Always Free eligible Arm A1 Ubuntu VM (subject to regional capacity), MongoDB Atlas Free, Chroma Cloud and a Cerebras API key. The official Oracle documentation currently describes up to 2 OCPUs and 12 GB RAM for Always Free tenancies. You must verify Arm support for every image and model on your VM; this complete stack has not been tested on Oracle. Oracle may reclaim idle free VMs. A private/home Linux machine running Docker Compose is another no-hosting-fee option, but requires your own power and connectivity.

1. Install Docker Engine and the Compose plugin on the VM, clone this repository and apply the supplied patch if needed.
2. Create an Atlas Free cluster and database user, restrict network access to your VM's public IP, and obtain the connection string. On your VM, copy `.env.example` to `.env`. Set `DATABASE_URL`, Chroma credentials, `CEREBRAS_API_KEY`, and a narrowly scoped `GITHUB_TOKEN`. Generate two distinct secrets using `openssl rand -hex 32` and fill `PATCHER_SECRET` and `BETTER_AUTH_SECRET`.
3. Configure HTTPS domains for frontend and API. Set `NEXT_PUBLIC_URL` to the frontend HTTPS origin, and `NEXT_PUBLIC_API_URL` and `BETTER_AUTH_URL` to the API HTTPS origin. The public API URL is embedded at frontend build time. Configure a reverse proxy for ports 3001 and 3000 with TLS. Restrict all other ports at both the cloud firewall and host firewall, and do not expose Redis, Prometheus, Blackbox Exporter, SuperPlane or the patcher publicly.
4. Initialize MongoDB indexes using the backend schema: `cd sre_anomaly && bun install --frozen-lockfile && bunx prisma db push && cd ..` (install Bun on the VM or run this in an equivalent container). Prisma MongoDB uses `db push`, not the checked-in SQL migrations. Then run `docker compose up -d --build`. Inspect `docker compose ps` and `docker compose logs`. Confirm login, adding a test service, metrics, and a test incident before relying on it.

This is a development deployment, not a production security sign-off. Public sign-up and user-supplied probe targets can allow server-side requests to internal networks; add access controls and network-level egress restrictions before exposing it to untrusted users. The patcher uses one GitHub token for all users; use only with trusted users and narrowly scoped repositories. AI-generated pull requests are not tested or verified by the existing health check; review them manually. The dashboard currently treats a created PR as resolved even though it has not been merged. The bundled SuperPlane canvas is incompatible with the protected patcher endpoint and its required `incidentId`; it needs an authenticated integration and a real incident ID before use. External API quotas and charges are separate from VM hosting; verify Cerebras, Chroma and GitHub limits.

## Option 2: frontend on Vercel, remaining services on a VM

Import the repository into Vercel, set the root directory to `web`, and set `NEXT_PUBLIC_API_URL` to the HTTPS API origin before building. Vercel Hobby is for personal, non-commercial use. Run the remaining services on an Always Free VM or your own machine as above, and set the backend's `NEXT_PUBLIC_URL` to the Vercel origin. The API and frontend should use compatible cookie settings and domains; verify cross-site sign-in before relying on a split-domain setup.

## Why Render alone is not a full free deployment

Render free web services sleep after inactivity, have ephemeral filesystems, and free background workers are unavailable. The continuous producer, worker and Prometheus storage therefore need another host or redesign. Render's free PostgreSQL is not a replacement for this app's MongoDB database.

References: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm ; https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/ ; https://vercel.com/docs/plans/hobby ; https://render.com/docs/free ; https://render.com/docs/migrate-from-heroku
