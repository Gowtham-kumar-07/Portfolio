-- ============================================================
-- About Section tables — run once in Supabase SQL Editor
-- Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- 1. about_section (single-row content store)
CREATE TABLE IF NOT EXISTS public.about_section (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  badge         TEXT        DEFAULT 'About Me',
  heading       TEXT        DEFAULT 'Editing Is Strategy, Not Just Craft.',
  description_1 TEXT        DEFAULT '',
  description_2 TEXT        DEFAULT '',
  image_url     TEXT        DEFAULT '',
  stat1_num     TEXT        DEFAULT '4+',
  stat1_label   TEXT        DEFAULT 'Years Editing',
  stat2_num     TEXT        DEFAULT '50M+',
  stat2_label   TEXT        DEFAULT 'Total Views',
  stat3_num     TEXT        DEFAULT '3×',
  stat3_label   TEXT        DEFAULT 'Avg Reach Growth',
  stat4_num     TEXT        DEFAULT '48h',
  stat4_label   TEXT        DEFAULT 'Turnaround',
  updated_at    TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.about_section ENABLE ROW LEVEL SECURITY;

CREATE POLICY "about_public_select"  ON public.about_section FOR SELECT USING (true);
CREATE POLICY "about_auth_insert"    ON public.about_section FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "about_auth_update"    ON public.about_section FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "about_auth_delete"    ON public.about_section FOR DELETE USING (auth.role() = 'authenticated');

-- Seed with one default row
INSERT INTO public.about_section (badge, heading, description_1, description_2,
  stat1_num, stat1_label, stat2_num, stat2_label,
  stat3_num, stat3_label, stat4_num, stat4_label)
VALUES (
  'About Me',
  'Editing Is Strategy, Not Just Craft.',
  'I''m a video editor specialising in short-form content that converts. I don''t just cut clips — I architect experiences designed to hook, hold, and convert viewers into followers, customers, and fans.',
  'With over 200 reels delivered and 50M+ views generated, I understand what makes content perform across Instagram, TikTok, and YouTube Shorts at a technical and psychological level.',
  '4+', 'Years Editing',
  '50M+', 'Total Views',
  '3×', 'Avg Reach Growth',
  '48h', 'Turnaround'
);

-- ─────────────────────────────────────────────────────────

-- 2. tools (dynamic list of software tools)
CREATE TABLE IF NOT EXISTS public.tools (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name          TEXT        NOT NULL DEFAULT '',
  icon_url      TEXT        DEFAULT '',
  display_order INTEGER     DEFAULT 0,
  is_active     BOOLEAN     DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.tools ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tools_public_select" ON public.tools FOR SELECT USING (true);
CREATE POLICY "tools_auth_insert"   ON public.tools FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "tools_auth_update"   ON public.tools FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "tools_auth_delete"   ON public.tools FOR DELETE USING (auth.role() = 'authenticated');

-- Seed with default tools
INSERT INTO public.tools (name, display_order, is_active) VALUES
  ('Premiere Pro',   1, true),
  ('After Effects',  2, true),
  ('DaVinci Resolve',3, true),
  ('CapCut',         4, true),
  ('Photoshop',      5, true),
  ('Lightroom',      6, true);
