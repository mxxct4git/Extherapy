# CMETA data and file storage

Supabase provides Postgres, Auth and Edge Functions. Uploaded files live in the
Cloudflare R2 bucket `extherapy`. Public activity posters and encrypted
membership attachments use separate top-level directories.

## Existing project deployment

Back up the current `R2_MEMBERSHIP_KEY` from `supabase/functions/.env` in
a secure password manager. Set the same value in Supabase Edge Function
Secrets before deploying either membership function. Replacing or losing this
key makes existing signatures unreadable. Keep all R2 credentials and this key
out of the portal, logs and Git. A fresh checkout must restore the existing
key from secure backup. Only generate a new 32-byte hex key for an empty store.

The three functions use relative imports from `supabase/functions/_shared`.
Deploy from the repository root so the CLI bundles these modules with each
function. Use the intended project reference. The CLI commands below target
the currently linked project.

```sh
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set --env-file supabase/functions/.env
supabase functions deploy membership-files
supabase functions deploy submit-membership --no-verify-jwt
supabase functions deploy activity-posters
```

Keep JWT verification enabled for both admin functions. The public application
form uses the existing `ALLOWED_ORIGINS` secret. Both admin functions use
`R2_ALLOWED_ORIGINS`. Include the portal's local origin
`http://localhost:4173` and production origin `https://www.cmeta.org.au`.
Supabase provides the URL, anon key and service role key to hosted functions.

Publish the updated portal with these functions. No SQL changes are required
for the existing database. During cutover, check for applications submitted
through the old function after the file migration. Copy and verify any missing
signatures before retiring the original private backups.

## Membership attachments

The public form sends a WebP signature to `submit-membership`. The function
checks the form and encrypts the attachment with AES-256-GCM before uploading
it. Each object contains a random 12-byte IV, ciphertext and authentication
tag. The full R2 key is authenticated as additional data. The relative path
in the database stays unchanged. A signature at
`<year>/<application-uuid>/signature.webp` maps to
`membership-applications/<year>/<application-uuid>/signature.webp.enc`.
The public R2 origin can serve the encrypted bytes. It must never receive
unencrypted membership files.

The portal sends an application ID and file kind to `membership-files`.
The function checks the active site admin, looks up the file under RLS,
decrypts it and returns binary content with caching disabled. The form does
not currently collect payment receipt uploads. The admin reader supports
encrypted receipts with the same path convention.

## Create the initial site administrator

The website uses a single backend role: `site_admin`.

Apply `create_membership_applications.sql` first, followed by
`create_admin_profiles.sql`. The latter also updates membership policies to use `site_admin`. Then create a local configuration file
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

For a new database, apply [create_activities.sql](migrations/create_activities.sql) to create the activities table, `site_admin` RLS policies, and the six activities that were previously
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
and current/past placement uses the end date in Melbourne. An activity stays
current through its final day. Recurring activities with no end date stay current.

### Upgrade an existing activities table

1. Back up `public.activities` and check that the schedule descriptions contain
   the dates and times you want to display, including for unpublished records.
2. Deploy the updated portal first. Refresh open admin tabs. Earlier builds still
   request the retired columns and will fail after the migration.
3. Run [drop_activity_schedule_columns.sql](migrations/drop_activity_schedule_columns.sql)
   in the Supabase SQL Editor. Existing installations only need this script.
   It stops before dropping anything if a Chinese schedule is blank or a
   non-recurring activity lacks an end date. Complete the listed records in
   the editor and rerun the script. The migration does not rewrite any rows.

### Activity posters on Cloudflare R2

New posters go to the public `extherapy` bucket. The browser resizes and encodes
each poster locally, asks the `activity-posters` Edge Function for a signed PUT
URL, then uploads directly to R2 when the administrator saves. The function
requires a signed-in `site_admin` with an active profile. Keep JWT verification
enabled for this function.

1. Use an R2 S3 Access Key ID and Secret Access Key with Object Read & Write
   scoped to `extherapy`. Put them in `supabase/functions/.env` as
   `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. For a fresh checkout, copy
   `supabase/functions/.env.example` to that path first. Keep all R2 credentials
   out of the portal and Git.
2. Set the public origin and poster options from `portal/.env.example` in
   `portal/.env` and the production frontend build environment. Restart Vite or
   rebuild after changing them. `VITE_R2_PUBLIC_URL` points to the bucket's public
   origin without a bucket path. The supplied r2.dev URL is for development.
   Use an R2 custom domain for production. Switching the origin does not
   require a database rewrite.
3. Match the function's `R2_ALLOWED_ORIGINS` to the browser origins allowed by
   the bucket's CORS policy. The upload sends a PUT with Content-Type
   `image/webp`. The browser sets Content-Length for the Blob. R2 DELETE requests
   are made from the function. No browser DELETE permission is needed.

With the default settings the portal accepts JPEG, PNG and WebP up to 15 MB,
limits the long edge to 1920 px and targets 500 KB with a 1 MB ceiling.
The function signs the exact upload size and content type for five minutes.
Unpublished posters are accessible to anyone who knows the object URL.

The database stores keys such as
`activities/<activity-uuid>/poster-zh-<file-uuid>.webp` in the existing columns.
After a successful save, replaced or explicitly removed
files are cleaned up. Failed saves trigger best-effort cleanup of new uploads.
The function checks both database columns before deleting an R2 object.

To verify a deployment, use a draft activity with a non-sensitive test poster.
Check the WebP preview, save, reload, and verify the image on the public origin.
Test two different language posters, then replace one and check that the other
still loads. Canceling the editor before saving should result in no upload.
