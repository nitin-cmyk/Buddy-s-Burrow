-- Drafts for News & Recaps: posts can be saved without going live.
-- Existing posts were already public, so they stay published, dated by when
-- they were created.

alter table public.news_recaps
    add column if not exists status text not null default 'published'
        check (status in ('draft', 'published')),
    add column if not exists published_at timestamptz;

update public.news_recaps
set published_at = created_at
where status = 'published' and published_at is null;

-- From now on a new post starts as a draft unless it's published explicitly
alter table public.news_recaps alter column status set default 'draft';

create index if not exists news_recaps_status_published_at_idx
    on public.news_recaps (status, published_at desc);
