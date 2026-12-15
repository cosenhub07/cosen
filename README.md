# Cosen — Campus Services Marketplace

**Cosen** ([cosen.online](https://cosen.online)) is a full-stack peer-to-peer campus marketplace where university students can discover, offer, book, and manage student-to-student services—including study help, tech assistance, photography, campus errands (**SendiYou**), and more—with real-time messaging, online payments, and an admin moderation panel.

---

## Features

- **Student Authentication & Verification**: Email/password signup, Google OAuth (`@react-oauth/google`), email verification, password reset, onboarding, and admin-reviewed student verification.
- **Service Marketplace**: Browse, search, filter, and post campus services with rich details, media uploads, seller profiles, and ratings/reviews.
- **Orders, Payments & Payouts**: End-to-end order lifecycle with Razorpay payment integration (plus manual payment support), configurable platform commission, and seller payout management.
- **Real-Time Chat & Presence**: Powered by Socket.IO for order-specific chat rooms, direct messages (DMs), and live online/offline user presence.
- **SendiYou Module**: Campus delivery and group errand requests.
- **Notifications & Banners**: In-app notifications and dynamic promotional banners.
- **Admin Panel (`/admin`)**: Dedicated admin layout for managing verifications, disputes, users, services, orders, payouts, and banners.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React 19, Vite 8, Tailwind CSS 3, React Router 7, Zustand, Axios, Socket.IO Client, Lucide React, Lottie React, Google OAuth |
| **Backend (`server/`)** | Node.js, Express 4, Socket.IO 4, JWT, bcryptjs, Multer, Express Validator |
| **Database & Storage** | Supabase (PostgreSQL), Cloudinary (image/media uploads) |
| **Payments & Messaging** | Razorpay, Brevo / Nodemailer / Resend (Email), Fast2SMS, Meta WhatsApp API |
| **Deployment** | Vercel (`client/vercel.json`) and Railway (`client/railway.toml`, `server/railway.toml`) |

---

## Project Structure

```text
cosen/
├── client/                     # React + Vite frontend
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── assets/             # Images, videos, animations
│   │   ├── components/         # Shared UI components & route guards
│   │   ├── hooks/              # Custom React hooks
│   │   ├── layouts/            # Admin layout
│   │   ├── lib/                # API client & helpers
│   │   ├── pages/              # Student pages, legal pages, and admin pages
│   │   ├── store/              # Zustand state stores
│   │   ├── App.jsx             # App routes
│   │   └── main.jsx            # Entry point
│   ├── package.json
│   ├── vercel.json
│   └── railway.toml
├── server/                     # Node.js + Express + Socket.IO backend
│   ├── config/db.js            # Supabase client setup
│   ├── middleware/auth.js      # JWT authentication middleware
│   ├── routes/                 # REST API route handlers
│   ├── supabase/               # SQL schema and migration scripts
│   ├── utils/                  # Email, SMS, WhatsApp, upload helpers
│   ├── server.js               # Express app & Socket.IO server entry point
│   ├── .env.example            # Backend environment template
│   ├── package.json
│   └── railway.toml
└── DESIGN.md                   # Design system reference
```

---

## Prerequisites

- **Node.js** `>= 20.19.0` (Node 20 or 22 recommended)
- **npm** (comes with Node.js)
- A **Supabase** project (PostgreSQL database + Service Role Key)
- Optional credentials for full functionality: **Google OAuth**, **Cloudinary**, **Razorpay**, **Brevo/SMTP**, **Fast2SMS**, and **Meta WhatsApp API**

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/cosenhub07/cosen.git
cd cosen
```

### 2. Install dependencies

```bash
npm --prefix client ci
npm --prefix server ci
```

### 3. Configure environment variables

#### Backend (`server/.env`)

Copy the example file and fill in your credentials:

```bash
cp server/.env.example server/.env
```

Key backend variables:

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default: `5000`) |
| `NODE_ENV` | `development` or `production` |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `JWT_SECRET` | Secret key for signing JWTs |
| `JWT_EXPIRE` | Token expiry (e.g., `7d`) |
| `CLIENT_URL` | Comma-separated allowed frontend origins (e.g., `http://localhost:5173`) |
| `FRONTEND_URL` | Base frontend URL used in email links |
| `ADMIN_EMAIL` | Admin notification email |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID (for token verification) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary media storage credentials |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay payment credentials |
| `PLATFORM_COMMISSION` | Platform fee rate (default: `0.10`) |
| `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME` | Transactional email configuration |
| `FAST2SMS_API_KEY` | SMS OTP delivery (optional) |
| `META_WA_ACCESS_TOKEN`, `META_WA_PHONE_NUMBER_ID` | WhatsApp OTP delivery (optional) |

#### Frontend (`client/.env`)

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### 4. Set up the Supabase database

Run the base SQL schema and incremental migrations in your Supabase SQL Editor (located in `server/supabase/`):

1. `server/supabase/schema.sql`
2. `server/supabase/schema_update.sql`
3. Feature migrations (`migrate_admin_features.sql`, `migrate_payouts.sql`, `migrate_sendiyou.sql`, `migrate_sendiyou_group.sql`, `migrate_photography.sql`, `migrate_playground.sql`, `migrate_food_friendship.sql`)

### 5. Run the application locally

Start the backend server (runs on `http://localhost:5000`):

```bash
npm --prefix server run dev
```

In a second terminal, start the frontend dev server (runs on `http://localhost:5173`):

```bash
npm --prefix client run dev
```

Verify the API health check at:

```text
GET http://localhost:5000/api/health
```

---

## API Overview

All REST endpoints are mounted in `server/server.js`:

| Endpoint | Purpose |
| --- | --- |
| `/api/health` | Service health check |
| `/api/auth` | Signup, login, Google OAuth, email verification, password reset |
| `/api/users` | User profiles and verification |
| `/api/services` | Service listings CRUD and search |
| `/api/orders` | Order creation, status updates, and lifecycle |
| `/api/reviews` | Ratings and reviews |
| `/api/messages` | Order chat history |
| `/api/conversations` | Direct message conversations |
| `/api/payments` | Razorpay order creation, verification, and webhooks |
| `/api/payouts` | Seller payout requests and processing |
| `/api/upload` | Cloudinary media uploads |
| `/api/notifications` | User notifications |
| `/api/sendiyou` | Campus delivery & group errand requests |
| `/api/banners` | Homepage/promotional banners |
| `/api/admin` | Admin dashboard, moderation, and dispute tools |

**Socket.IO Events**: `register_user`, `get_online_users`, `user_online`, `user_offline`, `join_order`, `send_message`, `receive_message`, `join_dm`, `send_dm`, `receive_dm`.

---

## Available Scripts

### Client (`client/`)

- `npm --prefix client run dev` — Start Vite development server
- `npm --prefix client run build` — Build production bundle (`client/dist`)
- `npm --prefix client run preview` — Preview production build locally
- `npm --prefix client run lint` — Run ESLint

### Server (`server/`)

- `npm --prefix server run dev` — Start Express server with `nodemon`
- `npm --prefix server start` — Start Express server with `node`

---

## Deployment

- **Frontend**: Configured for **Vercel** (`client/vercel.json` with SPA rewrites) and **Railway** (`client/railway.toml`).
- **Backend**: Configured for **Railway** (`server/railway.toml`) with health check at `/api/health`.
