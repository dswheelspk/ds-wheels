# DS Wheels starter

A mobile-friendly starter for a Pakistan-wide vehicle marketplace. It uses Supabase Auth, Postgres and Storage.

## Important status

This is a starter, not a live or production-ready website. It requires configuration, testing and a deployment step. Never share your Supabase password, service-role key, OTP or private keys.

## Included

- Customer sign-up and login
- Public display of approved ads
- Customer ad submission as `pending`
- Admin-only moderation actions (approve/reject)
- Vehicle detail fields and image upload to the private `vehicle-images` bucket
- Responsive layout for mobile screens
- Flexible brand/model text fields so new/import brands can be entered

## Configure

1. Install Node.js on a computer or use a suitable online development environment.
2. Extract this ZIP.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. In Supabase Project Settings > API, copy the Project URL and the publishable/anon key into `.env`.
   - Use only the publishable/anon key in browser code.
   - NEVER use the service_role/secret key in frontend code.
6. Run `npm run dev` for local testing and `npm run build` to build.

## Database assumptions

The existing Supabase project should already have:
- `public.ads` with the original columns (`user_id`, `title`, `category`, `city`, `price`, `phone`, `description`, `status`, `created_at`)
- Added columns: `brand`, `model`, `variant`, `year`, `mileage_km`, `engine_cc`, `transmission`, `fuel_type`, `condition`, `area`, `image_urls`
- Private Storage bucket `vehicle-images`
- `public.admin_users`, `public.is_ds_admin()` and the policies created in the guided setup

If a field/table is missing, review `database/verify_and_patch.sql` before running it. Do not rerun old setup SQL blindly.

## Security notes / remaining work

- Keep `vehicle-images` private. This starter uploads photos to user-specific folders.
- Public ad photo rendering through approved-only signed URLs still needs a dedicated server-side/edge-function implementation and policy review.
- Add stronger image validation, file size limits, rate limiting, spam controls, seller phone verification, reporting workflow, admin audit log and privacy/terms pages before public launch.
- Confirm that only a trusted owner account is in `admin_users`.
- Test all RLS policies with a separate customer account before launch.
- The admin dashboard in this starter can approve/reject ads, but admin role assignment must remain owner-controlled in Supabase.
