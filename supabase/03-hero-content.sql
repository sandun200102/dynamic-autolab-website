alter table public.hero_videos
  alter column video drop not null,
  add column if not exists eyebrow text,
  add column if not exists headline text,
  add column if not exists description text;
