# ARTIFY

ARTIFY uses Supabase as its only backend for authentication, database access, and storage.

## Environment

Create a `.env` file with your Supabase credentials:

```bash
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

## Run Locally

```bash
npm install
npm run dev
```

## Notes

- Authentication is handled with `supabase.auth`.
- User, artist, follow, and artwork data come from the existing Supabase tables.
- Auth, profiles, artworks, likes, comments, views, and events all share the single client in `src/integrations/supabase/client.ts`.
- Image uploads use the Supabase Storage buckets already defined in the migrations.
- No custom backend server is required.
