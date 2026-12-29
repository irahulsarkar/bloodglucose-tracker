<p>
  <img src="client/public/assets/icon-192.png" alt="Sweety app icon" width="96">
</p>

# Sweety: Blood Glucose Tracker

A web app where a diabetes patient records up to four blood glucose readings a day and reads daily and monthly reports.

Built with React (Vite), Chart.js, Node.js, Express and PostgreSQL.

<p>
  <img src="docs/icons/react.png" alt="React" title="React" width="36" hspace="8">
  <img src="docs/icons/nodejs.png" alt="Node.js" title="Node.js" width="36" hspace="8">
  <img src="docs/icons/express.png" alt="Express" title="Express" width="36" hspace="8">
  <img src="docs/icons/postgresql.png" alt="PostgreSQL" title="PostgreSQL" width="36" hspace="8">
  <img src="docs/icons/chartjs.png" alt="Chart.js" title="Chart.js" width="36" hspace="8">
  <img src="docs/icons/docker.png" alt="Docker" title="Docker" width="36" hspace="8">
</p>

## Video

[![Watch the video](docs/screenshots/today.png)](docs/sweety-intro.mp4)

[Watch the one-minute walkthrough](docs/sweety-intro.mp4)

## What it does

- Sign up and log in. Each person sees only their own readings.
- Record a reading for fasting, after breakfast, after lunch or after dinner.
- Edit or delete a reading. If something is wrong, the message says what to fix.
- See daily, month-to-date and previous-month reports with highest, lowest, average and count.
- Look at the last 14 days on a chart, with averages for each time of day.
- Print a report, or download every reading as a CSV file.

## Installation

You need [Git](https://git-scm.com/downloads) and [Docker Desktop](https://www.docker.com/products/docker-desktop/). Start Docker Desktop before step 3.

**1. Get the code**

```bash
git clone https://github.com/irahulsarkar/bloodglucose-tracker.git
cd bloodglucose-tracker
```

**2. Create the settings file**

```bash
cp server/.env.example server/.env
```

On Windows Command Prompt use `copy server\.env.example server\.env`.

Open `server/.env` and replace `change-me` after `JWT_SECRET=` with a long random string. If you have Node.js, this prints one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**3. Start the app**

```bash
docker compose up -d --build --wait
```

The first run downloads the images, so it takes a few minutes.

**4. Add sample data (optional)**

```bash
docker compose exec app node scripts/seed.js
```

This creates a demo account with about two months of readings.

**5. Open it**

Go to http://localhost:4000. Log in with `demo@sweety.test` and `demo1234`, or create your own account.

To stop the app, run `docker compose down`. Your readings are kept. `docker compose down -v` deletes them.

## Running it for development

You need Node.js 22 or newer, and Docker for the database. Do steps 1 and 2 above first.

```bash
cd server
npm install
cd ../client
npm install
cd ..

docker compose up -d --wait db
docker compose exec db createdb -U postgres sweety_test

cd server
npm run db:setup
npm run db:seed
```

Then open two terminals:

```bash
cd server
npm run dev      # API on http://localhost:4000
```

```bash
cd client
npm run dev      # app on http://localhost:5173
```

If the Docker app is still running, stop it first with `docker compose stop app`, because both use port 4000.

## Tests

```bash
cd server
npm test
```

The tests empty the database in `TEST_DATABASE_URL`. They refuse to run if it is the same as `DATABASE_URL`.

## Settings

These live in `server/.env`. See `server/.env.example`.

| Name | What it is |
|---|---|
| `PORT` | Port for the API |
| `DATABASE_URL` | The app's database |
| `TEST_DATABASE_URL` | A separate database that the tests may wipe |
| `JWT_SECRET` | Used to sign login tokens. Keep it private |
| `APP_TIMEZONE` | Decides what "today" means. India by default |

## Screenshots

| | |
|---|---|
| ![Sign in](docs/screenshots/sign-in.png) | ![Today](docs/screenshots/today.png) |
| ![Adding a reading](docs/screenshots/validation.png) | ![Last 14 days](docs/screenshots/analysis.png) |
| ![Daily report](docs/screenshots/daily-report.png) | ![Month-to-date report](docs/screenshots/month-to-date-report.png) |
| ![Previous month report](docs/screenshots/previous-month-report.png) | ![History](docs/screenshots/history.png) |

On a phone:

<p>
  <img src="docs/screenshots/mobile-today.png" alt="Today on a phone" width="250">
  <img src="docs/screenshots/mobile-add-reading.png" alt="Adding a reading on a phone" width="250">
  <img src="docs/screenshots/mobile-report.png" alt="A report on a phone" width="250">
</p>

## API

Every route except register and login needs an `Authorization: Bearer <token>` header. Errors look like `{ "error": "message" }`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Log in (`email`, `password`) |
| GET | `/api/readings?page=1&limit=20` | List readings, newest first |
| POST | `/api/readings` | Add a reading (`date`, `slot`, `value`) |
| PUT | `/api/readings/:id` | Edit a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports/:type?date=2026-10-15` | `daily`, `month-to-date` or `monthly` |

Slots are `morning`, `after_breakfast`, `after_lunch` and `after_dinner`.

## Notes

**Assumptions**

- "Morning" means the fasting reading.
- There is one reading per time slot per day. The database enforces this, so two requests at once cannot create a duplicate.
- Values are in mg/dl.
- "Monthly report" means the month before the selected date, so the app calls it "Previous month".
- Everyone is in one time zone, set by `APP_TIMEZONE`.
- Readings are not marked high or low, because targets differ from one patient to another. That is a call for their doctor.

**What I'd improve with more time**

- Move the login token from `localStorage` to an httpOnly cookie.
- Limit repeated login attempts.
- Add password reset.
- Let each user set their own time zone and target range, and switch between mg/dl and mmol/L.
- Add browser tests for the screens. The current tests cover the rules and the API.
- Work offline and sync later, for patients with a weak connection.
