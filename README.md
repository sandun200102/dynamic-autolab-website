# Auto Hub | Vehicle Service Station

React and Vite website with an Express API and Supabase Postgres, Auth and Storage. The public site covers vehicle maintenance, diagnostics and repairs for cars, SUVs, vans, motorbikes and three-wheelers. The bundled photographs are generated workshop illustrations and can be replaced with business photography.

## Run locally in VS Code

Install Node.js 22.12 or later. Keep the `client`, `server` and `shared` folders in the extracted project.

Terminal 1, from the project root:

```powershell
cd server
Copy-Item .env.example .env
npm i
npm run dev
```

Terminal 2, from the project root:

```powershell
cd client
npm i
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to http://localhost:4000 by default. If you change the server port, set `VITE_API_PROXY_TARGET` in `client/.env` to match. The bundled catalogue powers the public preview before connecting Supabase.

## Connect Supabase

1. In a new Supabase project's **SQL Editor**, run `supabase/01-schema.sql`, then `supabase/02-seed.sql`. Use a separate Supabase project from the construction website or POS.
2. Under **Authentication → Users**, create and confirm an email/password user and copy their UUID.
3. Copy `server/.env.example` to `server/.env` and fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `ADMIN_USER_IDS`. The publishable and secret variables also accept the legacy anon and service_role keys respectively. Keep the secret server-side. Use comma-separated UUIDs for multiple admins.
4. Restart the application and visit http://localhost:5173/login.

Manage the service catalogue, gallery, gallery categories and optional hero videos in the admin dashboard. Photo and video uploads use Supabase Storage. Service requests land in the **Service Requests** dashboard section with vehicle type, model, selected service and preferred date. Staff contact the customer to confirm appointments.

## Customize business details

Set any of `VITE_STATION_PHONE`, `VITE_STATION_EMAIL`, `VITE_STATION_ADDRESS` and `VITE_STATION_HOURS` in `client/.env` to display verified station details on the contact page and in the footer. Restart Vite locally or rebuild for production after editing these public settings. Unset values are omitted.

For production, run `npm i` and `npm run build` in `client`, then `npm i` and `npm start` in `server`. Deploy the project structure with `shared` and the built `client/dist` alongside `server`. Express serves the website and API on the same origin and uses the hosting platform's `PORT` if provided.

The homepage includes the workshop timeline, animated counts, values, inspection standards, workshop tour, vision and mission, FAQ, booking and vehicle care guides. The tour uses the included workshop images until you publish a video in Hero Videos. Enable the customer review carousel by setting `VITE_STATION_REVIEWS` to a JSON array of published reviews, each with a `name` and `text`.

## Homepage hero

For an existing database, run `supabase/03-hero-content.sql` once. New projects get the required columns from `01-schema.sql`.

Open **Admin → Hero Video & Text**. Add an active slide, or edit an existing one to change its eyebrow, headline, description or upload an MP4 or WebM (up to 50 MB). Active slides play by sort order. A text-only slide uses the bundled workshop photo-motion clip. An empty playlist uses the bundled clip and default copy.

Customer reviews appear below Appointments. Add at least two real reviews in `VITE_STATION_REVIEWS` to enable automatic rotation every 5.5 seconds. Restart Vite or rebuild after changing the configuration.

## Website settings and appointments

Run `supabase/04-site-admin.sql` after setting up the previous SQL files. Sign in at `/admin` with the Supabase Auth account configured in `ADMIN_USER_IDS`.

- **Website Settings** manages business name, tagline, logo, contact details and HTTPS social media links. Logo uploads accept PNG, JPG and WebP. These settings appear on the public website after saving.
- **Workshop Gallery**, **Services**, and **Hero Video & Text** manage photos, gallery videos, service details, and homepage video and text.
- **Appointment Bookings** shows incoming requests. Staff can mark them New, Confirmed, Completed or Cancelled. Status changes are internal and do not send email or SMS.

## Website bookings in POS Neon

1. Run `scripts/website-bookings.sql` from the POS ZIP in the Neon SQL Editor for the POS database.
2. In `server/.env`, set `POS_BOOKINGS_DATABASE_URL` to a Neon connection string for that database, preserving its SSL settings. Keep this variable server-side. A dedicated database role with SELECT, INSERT, UPDATE on `public.website_bookings` and USAGE on its identity sequence can be used.
3. Run `npm i` in `server` and restart both applications. New bookings appear in Website Admin and in POS → Appointment booking → Website bookings. Supabase still provides website admin authentication, website content and media storage.

To import older bookings, run `npm run bookings:import` once from `server` with your original Supabase settings and Neon URL configured. This copies existing records and preserves their statuses. Re-running the import skips bookings already imported.

After updating, rerun the POS `scripts/website-bookings.sql` on Neon to add the vehicle number and preferred time to your existing table. Older bookings remain available. A preferred time is recorded in Sri Lanka local time and is confirmed by staff.

Rerun the updated POS `scripts/website-bookings.sql` in Neon after the POS database has been initialized. It adds the website vehicle brand and POS appointment contact/vehicle fields without changing older bookings. Website appointments and POS appointments use Sri Lanka local time. The POS **Add to calendar** action confirms the existing booking without creating a duplicate. WhatsApp opens a prefilled draft.

## Vehicle strip and POS booking options

Run `supabase/05-vehicle-strip.sql` in Supabase. Under **Website Content → Vehicle Strip Images**, upload images, choose their sort order and publish them.

Run `server/sql/pos-booking-options.sql` once in the POS Neon database after the POS database is initialized. It adds the POS's built-in vehicle catalogue and jobs to its existing options table without replacing custom options. The website reads this public-facing catalogue through its server using the existing `POS_BOOKINGS_DATABASE_URL`. To add options, use **POS → Registration Options**. If a separate website database role is used, grant it SELECT on `public.vehicle_registration_options`.

The public Services page and homepage service cards use the same POS Neon Initial Job catalogue as the booking dropdown. Website Admin service records can supply images and copy for matching service names. Add new services under POS Registration Options → Initial job.

## Manage customer reviews

Run `supabase/06-customer-reviews.sql` in the website Supabase SQL Editor. Open **Website Admin → Website Content → Customer Reviews** to add, edit, publish or hide reviews and set their sort order. Published reviews appear on the public website after refresh. Once the table is installed, re-add any reviews previously configured through `VITE_STATION_REVIEWS` to manage them here.

## Vercel frontend and Render API

- Keep Vercel Root Directory at the repository root containing `vercel.json`, `client`, and `shared`. The config installs and builds the frontend and supports direct links such as `/admin`.
- Set `VITE_API_BASE_URL` in Vercel to the deployed API origin, for example `https://your-api.onrender.com`. Leave off `/api`. Redeploy the frontend after saving it.
- Set `FRONTEND_ORIGINS` on Render to the exact Vercel origin, for example `https://your-site.vercel.app`. Use a comma-separated list if needed and leave off trailing slashes. Redeploy the backend. Keep all database credentials on Render.
- Before testing Vercel, open the Render URL with `/api/site` and verify it returns JSON.
