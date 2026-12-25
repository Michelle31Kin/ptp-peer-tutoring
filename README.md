# PTP Learn: Peer to Peer Tutoring

PTP Learn is a web app where University of Ghana students who did well in a course tutor other students for a small fee. Learners find a tutor by course code, book a session, pay PTP by MoMo, and rate the tutor afterwards. PTP checks every tutor's grades before they appear in search, confirms every payment, and pays tutors out.

The first phase serves the **Computer Science Department**. Built by Group 23 for DCIT 317 (IT Project Management).

## Features

- **Sign up and log in** with a university email (`@st.ug.edu.gh` only), as a learner or a tutor
- **Tutor profiles**: courses taught with the grade the tutor got, price per session, session length, availability
- **Search** tutors by course code; only tutors approved by an admin are shown
- **Booking**: the price is fixed from the tutor's price per session at the moment of booking
- **MoMo payment to PTP**: the learner sends the amount to PTP's MoMo number and enters the transaction ID; an admin confirms it before the booking is confirmed
- **Admin**: approve or reject tutors, confirm payments, see platform statistics
- **Ratings and reviews**: learners rate completed sessions; each tutor's average updates automatically

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas with Mongoose |
| Login | JSON Web Tokens (JWT), passwords hashed with bcrypt |
| Project management | Trello board, GitHub pull requests |

## Folder structure

```
ptp-peer-tutoring/
├── client/                 React app (pages people see)
│   ├── .env.example
│   └── src/
└── server/                 Express API
    ├── .env.example
    └── src/
        ├── index.js        starts the server
        ├── app.js          middleware and routes
        ├── seed.js         creates the admin account
        ├── config/db.js    connects to MongoDB
        ├── middleware/     auth.js: login and role checks
        ├── models/         User, TutorProfile, Booking, Review
        └── routes/         auth, tutors, bookings, admin, reviews
```

## Getting started

You need **Node.js 20 or newer**, **Git**, and the team's **MongoDB Atlas connection link** (ask the team lead privately; never commit it).

### 1. Clone the repo

```
git clone https://github.com/Michelle31Kin/ptp-peer-tutoring.git
cd ptp-peer-tutoring
```

### 2. Run the server

```
cd server
npm install
```

Create your settings file from the example. On Windows PowerShell:

```
Copy-Item .env.example .env
```

On macOS or Linux: `cp .env.example .env`

Fill in `server/.env` (see **Environment settings** below), then:

```
npm run seed     # creates the admin account (first time only)
npm run dev      # starts the API on http://localhost:5000
```

You should see `MongoDB connected` and `PTP API running on http://localhost:5000`. Check it at http://localhost:5000/api/health.

### 3. Run the client

In a second terminal, from the repo folder:

```
cd client
npm install
Copy-Item .env.example .env
npm run dev      # opens on http://localhost:5173
```

| Client command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run lint` | Check the code with Oxlint |
| `npm run preview` | Preview the production build |

## Environment settings

**`server/.env`**. Never commit this file; `.gitignore` keeps it out of GitHub.

| Setting | What it is | Example (fake) |
| --- | --- | --- |
| `PORT` | Port the API runs on | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection link, with `/ptp` after `.net` | `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/ptp` |
| `JWT_SECRET` | Long random string used to sign login tokens | output of `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | How long a login lasts | `7d` |
| `ALLOWED_EMAIL_DOMAIN` | Only emails ending in this can sign up | `st.ug.edu.gh` |
| `CLIENT_URL` | Where the React app runs (for CORS) | `http://localhost:5173` |
| `ADMIN_NAME` | Admin's display name | `PTP Admin` |
| `ADMIN_EMAIL` | Admin's login email | `admin@st.ug.edu.gh` |
| `ADMIN_PASSWORD` | Admin's password | a strong password |
| `PTP_MOMO_NAME` | Name learners see when paying | `PTP Learn` |
| `PTP_MOMO_NUMBER` | PTP's MoMo number learners pay into | `0240000000` |
| `PTP_MOMO_NETWORK` | That number's network | `MTN MoMo` |

**`client/.env`**

| Setting | What it is | Example |
| --- | --- | --- |
| `VITE_API_URL` | The API's address, including `/api` | `http://localhost:5000/api` |

## How a booking works

```
Learner books ──► pending_payment
Learner pays PTP by MoMo and enters the transaction ID ──► awaiting_confirmation
Admin finds the payment in PTP's MoMo messages ──► confirmed
   (not found ──► back to pending_payment)
Tutor marks the session done ──► completed ──► learner can rate it
Either side can cancel before completion ──► cancelled
```

A transaction ID can only be used once.

## API

All paths start with `/api`. "Login" means the request sends `Authorization: Bearer <token>`. Errors come back as `{ "message": "..." }`.

| Method and path | Who | What it does |
| --- | --- | --- |
| `GET /health` | Anyone | Checks the API is running |
| `POST /auth/register` | Anyone | Sign up: `name`, `email`, `password`, `role` (learner or tutor), `phone` |
| `POST /auth/login` | Anyone | Log in: `email`, `password`; returns a token |
| `GET /auth/me` | Login | The logged-in user |
| `GET /tutors?course=DCIT201` | Anyone | Approved tutors, optionally by course |
| `GET /tutors/:id` | Anyone | One approved tutor's profile |
| `GET /tutors/me` | Tutor | The tutor's own profile |
| `PUT /tutors/me` | Tutor | Create or update own profile: `bio`, `courses`, `sessionPrice`, `sessionMinutes`, `availability`, `momoNetwork` |
| `POST /bookings` | Learner | Book: `tutorProfileId`, `course`, `scheduledAt`, `note` |
| `GET /bookings/mine` | Login | My bookings, as learner or tutor |
| `GET /bookings/:id/pay-info` | Learner | PTP's MoMo number, amount and reference |
| `PATCH /bookings/:id/pay` | Learner | Submit MoMo `transactionId` and `senderNumber` |
| `PATCH /bookings/:id/cancel` | Learner or tutor | Cancel a booking |
| `PATCH /bookings/:id/complete` | Tutor | Mark a confirmed session as done |
| `POST /reviews` | Learner | Rate a completed session: `bookingId`, `rating` (1–5), `comment` |
| `GET /reviews/tutor/:tutorProfileId` | Anyone | A tutor's reviews |
| `GET /admin/stats` | Admin | Counts for the admin dashboard |
| `GET /admin/tutors/pending` | Admin | Tutors waiting for approval |
| `PATCH /admin/tutors/:id/approve` | Admin | Approve a tutor |
| `DELETE /admin/tutors/:id` | Admin | Reject a tutor's profile |
| `GET /admin/payments` | Admin | Payments waiting to be checked |
| `PATCH /admin/payments/:id/confirm` | Admin | Payment received: booking confirmed |
| `PATCH /admin/payments/:id/reject` | Admin | Payment not received: back to pending |

## Working on the project

1. Pick up a card on the Trello board and move it to **In progress**.
2. Get the latest code: `git checkout main`, then `git pull`.
3. Make a branch: `git checkout -b feature/short-name`.
4. Commit as you go, then push: `git push -u origin feature/short-name`.
5. Open a pull request into `main`, move the card to **In review**, and ask a teammate to review.
6. After it's merged, move the card to **Done**.

Never commit `.env` files, passwords or the database link.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `MONGODB_URI is missing` | `.env` is not inside `server/`, or you ran the command from the wrong folder |
| `queryTxt ETIMEOUT` or `ENOTFOUND` | Your network is blocking the database lookup: try a phone hotspot |
| `TLSV1_ALERT_INTERNAL_ERROR` | Your IP isn't allowed in Atlas: Network Access must include `0.0.0.0/0` |
| `bad auth` | Wrong password in `MONGODB_URI` |
| `Cannot find module ... .js` | The file is missing or misnamed, or `.js` was left off the import |
| `EADDRINUSE :::5000` | The server is already running in another terminal |
| `Please log in.` from the API | The request has no token, or it expired: log in again |

## Coming next

- Frontend pages and the learner, tutor and admin dashboards
- Chat between learners and tutors
- Session room with a timer that records how long each session lasts
- Tutor payouts from PTP, based on completed sessions and ratings
- Deployment online

## Team: Group 23

| Member | Role |
| --- | --- |
| Michelle Nana Abena Asantewaa Sarfo | Team lead, backend, testing, fronrend, documentation |
| Joel Mintah | UI/UX |
| Michael | Documentation |
| Jesse Tetteh-Quarshie | Backend |
