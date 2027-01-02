# CleenFleet setup

Three apps share one database.

| Folder | What it is | Built with |
| --- | --- | --- |
| `apps/resident-app` | Resident phone app | Expo, React Native |
| `apps/driver-app` | Truck driver phone app | Expo, React Native |
| `apps/admin-dashboard` | Council website | Next.js |
| `packages/` | Shared colours, words (English, Sinhala, Tamil), types and screen parts | TypeScript |
| `supabase/` | Tables, security rules, functions, demo data | PostgreSQL, PostGIS |
| `frontend/`, `backend/` | First-round skeleton, kept for reference | |

## 1. Run everything on one laptop

Needs Node.js 22 or newer. No Docker, Supabase account or map key.

```
npm install
npm run demo
```

The first run builds the apps, so it takes a few minutes. Then open:

- Resident app: http://localhost:8081
- Driver app: http://localhost:8082
- Council website: http://localhost:3000

Open `supabase/local/.data/demo.json` locally and use only the `password` field for the seeded users. Never share this file. Run `npm run demo -- --build` after pulling updates. The local server upgrades existing demo databases in place. Back up your local records before using `npm run db:reset`, which replaces them.

Demo logins are at the top of `supabase/seed.sql`: two council users (an admin and a dispatcher), three drivers (`DR-219` has no route, so use it to try a handover) and three residents. New residents can sign up; the local demo sends no email, so the app shows the code. In the driver app, **Profile → Try a scenario → Demo GPS** moves the truck by itself. It is a made-up position and appears only with the local database.

`npm run db:reset` brings the demo data back (stop the demo first). After changing code, use `npm run demo -- --build`.

### Driver approval and follow-ups

1. Log in as `DR-204`. In a browser choose **Use employee ID and password**, enter the password again, and submit the check-in. If the camera is unavailable, select **Camera isn't working**.
2. In the council dashboard, open **Driver verification**, check the employee and choose **Approve driver**. Both photo and camera-unavailable check-ins wait for a supervisor. A rejected check-in needs a new submission.
3. Return to the driver app and open the dashboard. Choose the waste type for an extra shift. Complete the crew and truck checks, then enable Demo GPS and start.
4. Schedule a follow-up for a future time or use **Dispatch now** for a crew on the road. The driver sees the date and time. Completion opens at the start of the slot. Add proof if requested.

## 2. Run on real phones

1. Install **Expo Go** on both phones. Use the same Wi-Fi as the laptop.
2. In three terminals: `npm run db`, `npm run resident`, `npm run driver`. In a fourth: `npm run admin`.
3. Scan each QR code. If a phone cannot connect, allow Node.js through Windows Firewall on private networks.

The driver app sends GPS every 15 seconds while the route is running **and the app is on screen**. It keeps the screen on. Sending with the screen locked needs a development build and Android's background location permission.

## 3. Move to a real Supabase project

1. Create a project at supabase.com. Turn on the `postgis` extension in the `extensions` schema.
2. `npx supabase link --project-ref YOUR-REF`, then `npx supabase db push`. Apply migrations through `20270102000006_pickup_workflow.sql` before deploying the updated clients. **Do not run `seed.sql`**: it is for the local simulator only.
3. Add your council, then its first admin (SQL editor and Authentication → Users):

   ```sql
   insert into councils (name) values ('Your council') returning id;
   -- Create the user first in Authentication → Users, then:
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'admin@example.lk';
   delete from residents where id = (select id from auth.users where email = 'admin@example.lk');
   update profiles set role = 'admin', council_id = 'COUNCIL-ID' where id = (select id from auth.users where email = 'admin@example.lk');
   ```

4. Copy each `.env.example` to `.env` (`.env.local` for the website) and fill it in. The service role key belongs only in the website's server settings.
5. Authentication → Email templates: the phone apps ask for a six-digit code, so put `{{ .Token }}` in **Confirm signup** and **Reset password**. For council staff, also add this link to **Reset password**: `https://YOUR-SITE/reset#email={{ .Email }}&token={{ .Token }}`.
6. Vercel: import the repository, set the root folder to `apps/admin-dashboard`, add the same three variables.

## 4. Alerts while the app is closed

Without this step, alerts show only while the resident app is open. Pickup reminders always work, because the phone keeps them itself.

1. `npx eas init` in `apps/resident-app`. Put the project id in `EXPO_PUBLIC_EAS_PROJECT_ID`.
2. Android needs Firebase (FCM) credentials: follow Expo's "Push notifications setup".
3. `npx supabase functions deploy push --no-verify-jwt` and `npx supabase secrets set PUSH_SECRET=a-long-random-text`.
4. Supabase → Database → Webhooks: on INSERT in `notifications`, call the `push` function with the header `x-push-secret`.

## 5. Android APK

`npx eas build -p android --profile preview` in each phone app. Set `GOOGLE_MAPS_ANDROID_KEY` (Maps SDK for Android) first, or the map is blank. In Expo Go and in the browser no key is needed. The website uses OpenStreetMap; its public map server is for light use only, so choose a paid or own map service before a real launch.

## Checks

```
npm run typecheck
npm test
```

`npm test` runs the real migrations and the whole pickup story through the official Supabase client, including who may see what.

If the test runner cannot bind a TCP port, the temporary test database uses in-memory HTTP and realtime adapters. All assertions still run. This verifies event delivery inside the process. Use the [manual browser guide](submission_4/MANUAL_TEST.md) to check actual network connections and screen layouts.

**About `supabase/local`:** the official local Supabase needs Docker. This small server replaces it on a laptop without Docker. It runs the same SQL on real PostgreSQL with PostGIS, but it answers only the calls these apps make. Never put it on the internet.
