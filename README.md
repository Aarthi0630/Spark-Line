# Spark-Line
Spark-Line is a lightweight Telegram bot that helps users log daily events and generate social-media-ready posts from those events using generative AI (Gemini). It is built using Node.js, Telegraf (Telegram Bot framework), Mongoose (MongoDB ODM), and Google Generative AI.

---

## Table of contents
- Project overview
- Architecture & System Design
- Data model (brief)
- Requirements
- Setup & local development
- Running & testing
- Troubleshooting
- Security & deployment notes
- Future enhancements
- License & contributions

---

## Project overview
Spark-Line provides a simple chat-based “post generation” experience: a Telegram user can log daily events, then ask Spark-Line to generate social media posts (LinkedIn, Facebook, Twitter style) using Google’s Gemini generative model. Events and user data are persisted in MongoDB.

- Language: JavaScript (Node.js)
- Bot framework: Telegraf
- Database: MongoDB (Mongoose)
- AI: Google Generative AI (Gemini)

This repository contains server code (`server.js`), Mongoose models (`src/models`), a DB connector (`src/config/db.js`) and a small test script (`scripts/test-upsert.js`) used for validating duplicate-key recovery logic.

---

## Architecture & System Design

System components:
- Telegram (client): Users interact with the Telegram bot.
- Bot server (Telegraf): The server receives updates and runs handlers (/start, /generate, and message handlers).
- DB (MongoDB): Stores user and event documents.
- Generative AI: Google Gemini model is used to create social media posts.

High-level flow:

1. Telegram user sends /start — bot creates or updates a user in MongoDB based on `tgId`.
2. Telegram user sends plain text (not starting with `/`) — bot stores it as an event with `text`, `tgId`, and `createdAt`.
3. Telegram user sends /generate — the server loads events for the user for today and builds a prompt for Gemini; response is returned to the user.

ASCII architecture diagram:

```
User (Telegram) <---> Telegraf Bot (server.js)
          |                     |                
          |                     |---> MongoDB (users, events)
          |                     |
          |                     |---> Gemini / Generative AI -> Generates Content
```

Design notes:
- Users are identified primarily by `tgId` (Telegram user ID) to avoid relying solely on `username`, which is not unique or stable.
- Indexes: `tgId` is unique; `userName` is `sparse` and `unique`, to allow null usernames and prevent duplicates.
- Duplicate username handling: the bot attempts to set `userName` on a user, but if another record has the same `userName`, it will retry the update without `userName` to avoid E11000 duplicate key errors.

---

## Data model (brief)
- User (Mongoose model): `tgId` (Number, unique), `userName` (String, sparse unique), `firstName`, `lastName`, `isBot`, `languageCode`, and timestamps.
- Event (Mongoose model): `text` (String), `tgId` (Number, index), `createdAt`.

---

## Requirements
- Node.js >= 18 (this project tested with Node v23.9.0) 
- npm (or pnpm/yarn)
- MongoDB — a cluster or local instance. (Atlas is recommended for quick setup.)
- Telegram bot token (register via BotFather)
- (Optional) Google Gemini API key (Gemini or Google Generative AI credentials)

---

## Setup & local development

1. Clone repository and install dependencies:
```powershell
git clone <repo-url>
cd Spark-Line
npm install
```

2. Create a `.env` file in the root (do not commit this file). Example environment variables:
```dotenv
# Telegram bot token (required)
BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN

# Mongo connection string (if using Atlas)
MONGO_CONNECT_STRING=mongodb+srv://<username>:<password>@<cluster>/SparkLine?retryWrites=true&w=majority

# Google Gemini API key (optional, used for /generate)
GEMINI_API_KEY=AIza...YOUR_KEY

# Optional: OPENAI_KEY if you plan to use OpenAI instead
# OPENAI_KEY=sk-...
```

Note: The project accepts both `MONGO_URI` and `MONGO_CONNECT_STRING` environment variable names for flexibility.

3. Start the server (development mode with nodemon):
```powershell
npm run dev
```

4. Start the UI (static UI is in `tests/ui`):
```powershell
npm run start:ui
```

---

## Running & testing

1. Run the server (see logs for `MongoDB connected` and `userName index created`).
2. Start a conversation with your Telegram bot using your token via BotFather and invite it to a chat or open in direct messages.
3. Commands:
- `/start` — registers the user (creates or updates user entry by `tgId`).
- Send plain text — logs an event for today for the calling user.
- `/generate` — generates social posts from the user’s events for today using Gemini.

Testing duplicate handling:
```powershell
node scripts/test-upsert.js
```
This small script tests duplicate username handling: it creates two users with the same `userName`; the second user is created without `userName` after retrying due to duplicate errors.

---

## Troubleshooting

- ERR_MODULE_NOT_FOUND: If you receive an error like `Cannot find module './src/models/User.js'`, ensure the `src/models` files exist. This repo contains `User.js` and `Event.js`.
- Duplicate Key (E11000): If you see a `MongoServerError: E11000 duplicate key error collection` for `userName`, the code now retries the update without `userName`. If the issue persists, check existing indexes and records. You can drop the `userName_1` index and rebuild as needed.
  - To repair indexes in MongoDB shell:
  ```js
  use SparkLine;
  db.users.dropIndex('userName_1');
  db.users.createIndex({ userName: 1 }, { unique: true, sparse: true });
  db.users.createIndex({ tgId: 1 }, { unique: true });
  ```
- Bot not replying: confirm `BOT_TOKEN` is valid and the bot is running. Inspect server logs for errors.
- Gemini errors: confirm `GEMINI_API_KEY` is present; examine logs for model or API errors and rate-limiting responses.

---

## Security & Deployment Notes
- Keep all secrets in environment variables or secret management tools (Azure Key Vault, AWS Secrets Manager).
- Protect bot token, DB URI, and API keys. Do not commit `.env` files.
- Consider using server-side verification for incoming Telegram webhooks if you move to webhooks instead of polling.

Deployment suggestions:
- Dockerize the app with a multi-stage Dockerfile (a small Node image for production).
- Use a process manager or container orchestrator (PM2, Kubernetes) to maintain uptime.
- Add a CI pipeline that runs tests and linting, and validates that DB indexes are created as expected.

---

## Future enhancements
- Use a job queue (Redis + BullMQ, RabbitMQ) for offloading heavy AI generation tasks so the bot remains responsive.
- Add user rate limits and quotas to prevent misuse and manage costs from the Gemini API.
- Add a simple web UI where users can view or edit the events they've logged (and manage username claims).
- Add user profiles and an explicit `claimUserName` flow for claiming, changing, and reconciling `userName` safely, including an approval flow.
- Add unit and integration tests (use `mongodb-memory-server` for fast Mongo tests).
- Add logging, tracing, and metrics (OpenTelemetry, Prometheus/Grafana) to track errors, latency and usage.
- Add an admin panel to monitor usage and index conflicts and to clean data.
- Persist prior AI responses and build a history for the user to regenerate or edit prior posts.

---

## Contribution
- Fork the repo, create a topic branch for your changes, and open a PR.
- Please follow the repository code style (ES module syntax is used) and add tests when adding new behavior.

---

## File & Directory overview
- `server.js` — main bot server, handlers for `start`, message logging and `generate`
- `package.json` — project metadata and scripts
- `src/config/db.js` — MongoDB connector
- `src/models/User.js` — Mongoose user model
- `src/models/Event.js` — Mongoose event model
- `scripts/` — small helper scripts like `test-upsert.js` for sample/CI checks
- `tests/ui` — UI tests for a sample interface

---

## License
- The project uses ISC by default (see `package.json`).

---

If you want, I can extend the README with a clear `Dockerfile`, `docker-compose.yml`, additional `npm` scripts (lint/test) and an `.env.example` file. Tell me which items you’d prefer added and I’ll implement them next.
