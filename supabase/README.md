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
