-- ============================================================
-- Testimonials table — run this once in Supabase SQL Editor
-- Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- 1. Create the table
CREATE TABLE IF NOT EXISTS public.testimonials (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name          TEXT        NOT NULL DEFAULT '',
  role          TEXT        DEFAULT '',
  platform      TEXT        DEFAULT '',
  followers     TEXT        DEFAULT '',
  review        TEXT        DEFAULT '',
  rating        INTEGER     DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  avatar_url    TEXT        DEFAULT '',
  display_order INTEGER     DEFAULT 0,
  is_active     BOOLEAN     DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- 2. Enable Row Level Security
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- 3. Public site can read ALL rows (active filter applied in app code)
CREATE POLICY "testimonials_public_select"
  ON public.testimonials FOR SELECT
  USING (true);

-- 4. Authenticated admins can insert / update / delete
CREATE POLICY "testimonials_auth_insert"
  ON public.testimonials FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "testimonials_auth_update"
  ON public.testimonials FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "testimonials_auth_delete"
  ON public.testimonials FOR DELETE
  USING (auth.role() = 'authenticated');

-- 5. Seed with three sample testimonials (optional — delete if not needed)
INSERT INTO public.testimonials
  (name, role, platform, followers, review, rating, display_order, is_active)
VALUES
  (
    'Alex Johnson',
    'Fitness Coach',
    'Instagram',
    '280K',
    'My reels went from 5K to 500K average views in three months. The editing quality is unreal — every cut feels intentional.',
    5, 1, true
  ),
  (
    'Sarah Chen',
    'Brand Consultant',
    'LinkedIn',
    '95K',
    'Best investment I''ve made in my brand. The turnaround is fast, communication is clear, and the results speak for themselves.',
    5, 2, true
  ),
  (
    'Marcus Rivera',
    'E-commerce Founder',
    'TikTok',
    '1.2M',
    'I was paying 3x more elsewhere and getting half the quality. Switched immediately and haven''t looked back since.',
    5, 3, true
  );
