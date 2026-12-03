# ShopSphere — MERN fashion store

A local-development full-stack e-commerce demo built with React + Vite, Express, Node.js, and MongoDB. Includes product browsing/search/filter/sorting, JWT login/register, cart persistence, order placement, stock checks, order history, and an admin dashboard. Online payment processing is intentionally not implemented.

## Prerequisites
- Node.js 20.19+ (or a Node version supported by Vite 6) and npm
- MongoDB Community Server running locally, usually at `mongodb://127.0.0.1:27017`
- Git/VS Code optional

## 1. Configure the backend
```bash
cd server
npm install
```
Copy `.env.example` to `.env` and set a long random `JWT_SECRET`. Ensure MongoDB is running locally. The default URI is `mongodb://127.0.0.1:27017/shopsphere`.

Seed sample products and create/reset the local admin account:
```bash
npm run seed
```
Default local demo credentials are `admin@shopsphere.local` / `ChangeMe123!` unless changed in `.env`. Change them before using this beyond a local demo.

Start the API in one terminal:
```bash
npm run dev
```
API health check: `http://localhost:5000/api/health`.

## 2. Configure the frontend
In another terminal:
```bash
cd client
npm install
```
Copy `.env.example` to `.env` if you need a custom API URL. Then run:
```bash
npm run dev
```
Open `http://localhost:5173`.

## Main routes
- `/` homepage
- `/shop` searchable catalog
- `/product/:id` product detail
- `/cart` shopping bag
- `/register` and `/login`
- `/checkout` protected checkout (COD demo)
- `/orders` customer order history
- `/admin` protected admin dashboard

## API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create customer account |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Signed in | Current user |
| GET | `/api/products` | Public | List/search/filter/sort products |
| GET | `/api/products/:id` | Public | Product detail |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |
| POST | `/api/orders` | Signed in | Place order |
| GET | `/api/orders/my` | Signed in | Current user's orders |
| GET | `/api/orders` | Admin | List all orders |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |

## Important implementation notes
- Passwords are hashed with bcrypt; JWTs are sent in the Authorization header.
- The cart is persisted in browser localStorage. Never trust client-submitted prices: the server loads product prices and validates stock when creating an order.
- This starter decrements stock item-by-item. For production, use a MongoDB transaction on a replica set, atomic stock reservation, stronger rate limiting, request validation, audit logging, and tests.
- The JWT is stored in localStorage for ease of learning. For a production deployment, consider secure, HttpOnly cookies and appropriate CSRF protections.
- Images are sample remote Unsplash URLs. Replace with licensed assets or an image-storage service for a real store.
- The seed script resets the products collection and resets the configured admin password. Run it only when intended.
- This is a learning starter, not a production-audited commerce platform. Payment integration, tax rules, shipping-provider integration, email notifications, returns, and deployment hardening are future work.


## EMI Application Review

This feature adds an authenticated EMI application review and tracking workflow across the backend (`server/`), the EMI checkout app (`EMI/`), and the main store (`client/`).

### Environment setup
1. **Backend (`server/.env`)**: Copy `server/.env.example` to `server/.env` and configure:
   - `MONGODB_URI` (or local MongoDB; embedded `MongoMemoryServer` is used as fallback if local MongoDB is unreachable)
   - `PORT` (default `5000`)
   - `CLIENT_URL` (default `http://localhost:5173`)
   - `FIREBASE_PROJECT_ID`
   - `GOOGLE_APPLICATION_CREDENTIALS` (path to a Firebase Admin service account JSON file — required for `npm run seed:admin`)
   - `STORE_ADMIN_NAME`, `STORE_ADMIN_EMAIL`, `STORE_ADMIN_PASSWORD` (`role: "store_admin"`)
   - `EMI_ADMIN_NAME`, `EMI_ADMIN_EMAIL`, `EMI_ADMIN_PASSWORD` (`role: "emi_admin"`; both passwords must be strong and emails distinct — validated by `seed-admin.js`)
2. **Main Client (`client/.env`)**: Configure `VITE_API_URL`, `VITE_EMI_URL` (default `http://localhost:5174`), and `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
3. **EMI App (`EMI/.env`)**: Copy `EMI/.env.example` to `EMI/.env` and configure `VITE_API_URL`, `VITE_CLIENT_URL` (default `http://localhost:5173`), and the same `VITE_FIREBASE_*` keys from the main client Firebase project.

### Firebase Google Sign-In & Authorized Domains
1. In **Firebase Console → Authentication → Sign-in method**, enable **Google** (and **Email/Password** for admin login).
2. In **Firebase Console → Authentication → Settings → Authorized domains**, ensure both:
   - `localhost` (covers `localhost:5173` and `localhost:5174` in Firebase; add explicit host/origins if deploying to custom domains)
   - Both local dev origins `localhost:5173` (`client/`) and `localhost:5174` (`EMI/`) are expected when running locally.

### Running all three apps
Run each app in a separate terminal:
```bash
# Terminal 1 — API server (port 5000)
cd server
npm install
npm run dev

# Terminal 2 — Main ShopSphere store (port 5173)
cd client
npm install
npm run dev

# Terminal 3 — EMI checkout app (port 5174)
cd EMI
npm install
npm run dev
```

### Seeding the Admin User
Do **not** use `seed.js` when you only want to provision the admin account (`seed.js` updates products). Use:
```bash
cd server
npm run seed:admin
```
This creates or updates both admin accounts in Firebase Authentication (via `firebase-admin`) and upserts their MongoDB `User` records (`role: "store_admin"` and `role: "emi_admin"`).

### Testing the Workflow
1. **Submit EMI Application (`localhost:5174`)**:
   - Add items in ShopSphere (`localhost:5173`) and click Buy with EMI (or open `localhost:5174/?cart=...`).
   - Select an EMI plan, complete KYC/documents, and click **Confirm EMI Plan & Place Order**.
   - Sign in with Google when prompted (popup keeps your plan/cart state intact). An application (`EMI-YYYY-0001`) is created with status `Submitted` and documents copied to `server/private-uploads/emi-applications/<applicationId>/`.
2. **Customer Tracking (`localhost:5173/my-emi-applications`)**:
   - Sign in with Google on the main store and open **My EMI Applications** from the navbar.
   - Open an application to view the horizontal stepper, plan summary, history timeline, and 15-second live polling.
   - If status is `More Info Needed`, submit a note and/or replacement documents to return the application to `Submitted`.
3. **Admin Review (`localhost:5173/emi-admin`)**:
   - Sign in at `/emi-admin/login` with your seeded EMI Admin (`EMI_ADMIN_EMAIL` / `EMI_ADMIN_PASSWORD`). Store Admin (`/admin/login` → `/admin`) and EMI Admin (`/emi-admin/login` → `/emi-admin`) are completely isolated.
   - Inspect stats, filter/search applications, view customer KYC details and secure document previews, check **details verified**, and test **Mark Under Review**, **Request More Info** (requires remarks), **Reject** (requires remarks), and **Approve**.
