# Supabase accounts and collaboration

This app keeps PDF rendering and editing in the browser. Supabase is optional: without credentials, local PDF editing and this device's recovery storage continue to work. Supabase is used only after someone signs in and saves a PDF to the cloud.

## Set up a Supabase project

1. Create a Supabase project and open **Project Settings → API** (or the project's **Connect** dialog).
2. Copy the project URL and the publishable key (or legacy anon key) into a root `.env.local` file:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   ```

   `.env.local` is ignored by Git. Never put a service-role key in a browser environment variable.

3. In **SQL Editor**, run [`supabase/migrations/202612090001_collaboration.sql`](../supabase/migrations/202612090001_collaboration.sql) once. It creates the shared-document tables, role checks, invite RPCs, comment access rules, private `shared-pdfs` bucket, and the Realtime publication/policies.
4. In **Realtime → Settings**, disable **Allow public access** so the app's private `document:<uuid>` channels use the membership policy created by the migration.
5. In **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and add the local and deployed app URLs to the redirect allow list. Add your Vercel production and preview domains when available.
6. Keep email sign-in enabled. A Gmail address works with email/password; a Google button is also shown if you configure the Google OAuth provider and its callback URLs in Supabase and Google Cloud.
7. Restart the development server after creating `.env.local`:

   ```powershell
   npm run dev
   ```

## Deploying with Vercel

Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Vercel project's Environment Variables for the environments you use, then redeploy. Add the deployed URL to Supabase Auth's allowed redirect URLs. Do not set a service-role key in Vercel for this browser collaboration feature.

## How the current collaboration works

- Sign up/sign in, email confirmation, password reset, and optional Google OAuth use Supabase Auth.
- **Save current PDF to cloud** uploads a private PDF copy and its current annotations. Cloud documents are limited to 250 MB.
- The owner can invite an email as editor, commenter, or viewer. The generated link is a bearer secret tied to that email and expires after seven days. The owner must share the link themselves; this code does not send email.
- Editors' annotation changes are written through atomic per-annotation database functions and delivered to other connected members through Supabase Realtime. Concurrent edits to different annotations are preserved; simultaneous edits to the same annotation resolve to the latest database write.
- Comments and presence update live. Viewers and commenters get a read-only editing canvas.
- Offline work continues in the existing local editor and local recovery store. While an existing cloud document is offline, edits remain in the current browser session/recovery draft; the app detects reconnection and retries the annotation diff. It does not provide a durable background sync queue if the browser is closed before reconnection.
- Page organization operations (reorder, rotate, insert, duplicate, delete) and export output are not yet synchronized as shared revisions. The shared collaboration layer currently covers annotations and comments on the original shared PDF.

## Security notes

Every cloud table, invite, storage object, and private realtime topic is guarded by Supabase row-level security. The app does not use a service-role secret. Invite acceptance checks both the random token and the signed-in email. If you alter the migration or add database columns, preserve these rules and review them in Supabase before deploying.
