# TL Meeting Portal

A multi-level TL Meeting Management System. Any authorised officer (Chief Secretary, Additional Chief Secretary, Secretary, District Collector, CEO Zila Panchayat) chairs meetings from their own office, with its own dashboard, agenda, departments, officers and action points. Hindi by default, English on request.

People sign in with a user ID and password. `DEMO_MODE=true` turns sign-in off and shows sample data, for demonstrations only.

## Run it

You need Node 22.15 or newer and XAMPP (its MySQL).

```bash
npm install
# Start MySQL in the XAMPP Control Panel, and copy .env.example to .env.local
npm run db:setup     # creates the tables and loads the sample data
npm run users:uat    # temporary passwords for the sample accounts, in uat-accounts.txt
npm run dev          # http://localhost:3000
```

The database is `tlmeeting_db` on `localhost:3306`. Change `DB_*` in `.env.local` to use another server.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, run the build |
| `npm run check` | Types, lint, colour rule, secrets and tests. Run before every commit |
| `npm test` | Unit tests |
| `npm run db:migrate` | Apply new files in `db/migrations` |
| `npm run db:seed` | Load the samples into an empty database |
| `npm run users:uat` | New temporary passwords for all accounts with an office |
| `npm run users:admin -- <id> <name>` | The first administrator of a new installation |
| `npm run office:create -- <file>` | Set up a real office from a JSON file (see `config/office.example.json`) |
| `npm run db:backup` | Copy the database and uploads into `backups/` |
| `npm run db:restore -- <backup> <database>` | Put a backup into a new database and check it |
| `npm run test:uat` | Sign-in, access and full meeting-cycle checks against a running **test** portal |
| `npm run db:reset` | **Replace all records** with the samples |

## Documentation

- [Changes](docs/CHANGES.md): what was changed for production, and why
- [Architecture](docs/ARCHITECTURE.md): folders, layers, how a request flows, state, errors
- [Database](docs/DATABASE.md): tables, migrations, seeds
- [API](docs/API.md): every endpoint, who may call it, reply format
- [AI](docs/AI.md): Gemini now, local LLM or another API by settings; privacy
- [Deployment](docs/DEPLOYMENT.md): going live, security settings, backups, what still needs outside services
- [Acceptance testing](docs/UAT.md): checklist for each role
- [Conventions](docs/CONVENTIONS.md): naming, and how to add a feature, table or endpoint

## Before real use

See [Deployment](docs/DEPLOYMENT.md).
