# Gemma 15 - Party App

A modern PWA for event management (Invite-only 15th Birthday Party).

## Tech Stack
- React 18 + Vite + TypeScript
- Tailwind CSS + Framer Motion
- Supabase (Auth, DB, Realtime, Storage)
- React Query (TanStack)

## Setup Instructions

### 1. Supabase Setup
1. Create a new Supabase project.
2. Go to SQL Editor and run the content of `migrations.sql`.
3. Create Storage Buckets:
   - `avatars` (Public)
   - `user_photos` (Public for this demo, or restricted via RLS if using signed URLs)
4. Enable Auth Providers:
   - Email (enable "Magic Link" or OTP)
   - Disable "Confirm email" if you want smoother onboarding.

### 2. Environment Variables
Create `.env` in root:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Bootstrap Admin
In Supabase SQL Editor, run:
```sql
select claim_invite_code('ADMIN-SETUP');
-- This creates the first admin user linked to your current auth UID if logged in via app, 
-- or you can manually insert into profiles. 
-- BETTER: Log into the app, then in SQL:
-- UPDATE profiles SET role = 'ADMIN' WHERE user_id = 'YOUR_UUID';
```

### 4. Deploy
- **Vercel**: Import repo, set Environment Variables, Deploy.
- **Netlify**: Similar process.

## Scripts
- `npm run dev`: Local server.
- `npm run test`: Unit tests.
- `npm run build`: Production build.
