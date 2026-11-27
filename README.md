# Wanderlust

Wanderlust is a local-first personal travel inspiration application. The
feature implementation starts after the W-01 local boundary is verified.

## Local execution

Requirements: Docker Desktop with Compose, Python 3.13+ for local backend
work, Node.js 22+ and npm for frontend work, and a browser. The runnable
boundary itself uses the Python and Node images declared in `compose.yaml`.

1. Copy `.env.example` to `.env` (the `.env` file is ignored by Git).
2. Replace `POSTGRES_PASSWORD` with a local-only value.
3. Keep the documented free ports, or change both bindings after checking
   availability:

   - Frontend: `127.0.0.1:15273` → `frontend:5173`
   - Backend: `127.0.0.1:18082` → `backend:8000`
   - PostgreSQL is internal-only and has no host port.

4. Validate and start the isolated project named in `.env`:

   ```powershell
   docker compose --env-file .env config
   docker compose --env-file .env up --build -d
   ```

5. Open <http://127.0.0.1:15273/>. The page displays the environment identity
   and running revision.
6. Stop only this project when finished:

   ```powershell
   docker compose --env-file .env down
   ```

The Compose project name and volume names come from `.env` and must be unique
to the local environment. Compose does not stop or modify other projects.
`down` preserves both named volumes.

## Configuration and revision evidence

All credentials come from the uncommitted `.env` file. No credential is
required in committed source. `WANDERLUST_ENVIRONMENT` and
`WANDERLUST_REVISION` are passed to the backend and displayed by the browser
health page. Record the exact environment, revision, frontend URL, backend URL
and migration revision for each verification run; do not record the password.

The application remains local-first at launch and uses no required external
service for the coarse globe. At regional and city zoom levels, the browser
may load OpenFreeMap's dark MapLibre vector style from
`tiles.openfreemap.org` for full-surface coastlines, labels and major routes.
The detailed view follows pan and rotation, while the bundled Natural Earth
globe remains available if the external style or tile requests fail. The UI
displays OpenFreeMap/OpenStreetMap attribution; use remains subject to the
providers' published usage policies.

## Local Earth geography data

The globe texture is generated locally from
`frontend/earth-land.geojson`, a bundled Natural Earth 50m land dataset.
Natural Earth map data is public domain under its published terms:
<https://www.naturalearthdata.com/about/terms-of-use/>. The dataset source is
<https://github.com/nvkelso/natural-earth-vector/tree/master/geojson>.
The local texture is always available. Finer zoom detail is an optional
online vector-map view sourced from OpenFreeMap/OpenStreetMap and is not
required for launch or collection access.

## Recovery, migrations and safe cleanup

Use the same Compose project name and `.env` for every operation against an
existing local database:

```powershell
docker compose --env-file .env config
docker compose --env-file .env up --build -d
docker compose --env-file .env ps
docker compose --env-file .env restart backend
docker compose --env-file .env down
```

The database is persisted in the named volume from `POSTGRES_VOLUME_NAME`.
Uploaded/application files are persisted in `APP_VOLUME_NAME`.
`down` stops and removes containers but preserves both named volumes. Backend
startup runs numbered migrations `001` through `005` in order. Each applied
migration is recorded in `schema_migrations` with a SHA-256 checksum; a
restart replays no applied migration, and a changed, missing, duplicate, or
out-of-sequence migration fails explicitly rather than being silently
accepted. Migration and multi-step database failures roll back their
transaction; retry after correcting the reported failure.

For an isolated test run, use a separate `COMPOSE_PROJECT_NAME`,
`POSTGRES_VOLUME_NAME`, and `APP_VOLUME_NAME` in an uncommitted `.env.test`.
Clean up that test project without touching existing data:

```powershell
docker compose --env-file .env.test down
docker volume ls --filter "name=wanderlust-test"
```

Do not use `down -v` on a project containing data to keep. Only remove a
volume after stopping the isolated test project and confirming its exact
`POSTGRES_VOLUME_NAME` or `APP_VOLUME_NAME`; never remove a shared or
production volume. If a database is unavailable, the API returns an explicit
error and existing committed data remains in the named volume.
