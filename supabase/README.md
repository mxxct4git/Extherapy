# Supabase membership setup

From the repository root, link the Supabase CLI to the target project and deploy the migration and function:

```sh
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase functions deploy submit-membership --no-verify-jwt
```

Set the public site origins accepted by the function. Use a comma-separated list when production and preview sites are both required:

```sh
supabase secrets set ALLOWED_ORIGINS=https://example.com,http://localhost:5173
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically to hosted Edge Functions. The browser only uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

The migration creates two private buckets. The payment receipt bucket and database fields are reserved for a future upload flow; the current public form does not use them.

## Create the initial site administrator

The website uses a single backend role: `site_admin`.

Apply `create_membership_applications.sql` first, followed by
`create_admin_profiles.sql`. The latter also updates the membership and private
storage policies to use `site_admin`. Then create a local configuration file
and run the bootstrap script:

```sh
cd portal
cp .env.admin.example .env.admin.local
# Fill in .env.admin.local. Use a Supabase secret key or service_role key,
# never an anon/publishable key.
npm run admin:create
```

The script creates a confirmed Supabase Auth user with
`app_metadata.role = site_admin`, then inserts the matching `admin_profiles`
row. If the profile insert fails, it removes the newly created Auth user.

After the command succeeds, remove `ADMIN_PASSWORD` from `.env.admin.local`.

## Activities and courses

Apply `create_activities.sql` to create the activities table, public poster
bucket, `site_admin` RLS policies, and the six activities that were previously
hard-coded in the website. The insert statements omit both `id` and
`poster_path`: PostgreSQL generates UUIDs automatically and poster paths remain
null until an administrator uploads them.

The initial inserts use title checks, so rerunning the SQL does not duplicate
the six records. Activity rows are never physically deleted by the application;
the `is_published` flag controls whether a row is visible to the public. The
migration is safe to rerun after an earlier activities setup: it adds the
English `tags_en` and `poster_path_en` columns plus the poster-sharing flag, and
fills the initial records without overwriting tags already entered by an
administrator. Existing `poster_path` values remain the Chinese/default poster.
It also removes the retired `poster_alt_zh`, `poster_alt_en`, `is_featured`, and
`sort_order` columns; poster accessibility text now uses the localized title,
and current/past placement is derived from the activity end date and time.
