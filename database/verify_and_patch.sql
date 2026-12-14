-- Run only if you need to verify the existing setup.
-- This does not create a new admin or grant anyone admin rights.

ALTER TABLE public.ads
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS model TEXT,
  ADD COLUMN IF NOT EXISTS variant TEXT,
  ADD COLUMN IF NOT EXISTS year INTEGER,
  ADD COLUMN IF NOT EXISTS mileage_km INTEGER,
  ADD COLUMN IF NOT EXISTS engine_cc INTEGER,
  ADD COLUMN IF NOT EXISTS transmission TEXT,
  ADD COLUMN IF NOT EXISTS fuel_type TEXT,
  ADD COLUMN IF NOT EXISTS condition TEXT,
  ADD COLUMN IF NOT EXISTS area TEXT,
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- Check that the private image bucket exists:
SELECT id, name, public
FROM storage.buckets
WHERE id = 'vehicle-images';

-- Check admin table exists and list authorized admin IDs:
SELECT user_id, created_at FROM public.admin_users;
