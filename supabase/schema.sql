-- =====================================================================
-- Hiwar: Supabase (PostgreSQL) schema for the login-free Tunisian debate network.
--
-- How it works:
-- * No login. Each device creates an anonymous identity: a UUID
--   (profiles.id) and a random secret; only the secret's SHA-256 hash is
--   stored. The secret proves "it's really me" without email or password.
-- * The public can NEVER write to tables directly (RLS on, no grants).
--   The site reads VIEWS (debates, arguments, public profiles) and writes
--   only through FUNCTIONS (RPC) that check the secret, text length, rate
--   limits and a banned-words filter before saving.
-- * Moderation: 3 reports auto-hide a post; moderators (role obtained
--   with an invite code) review the queue; every action is logged publicly.
-- * Trends: debate_feed computes a "hot" score (activity in the last 48 h
--   divided by age) and a "divided" score (1 when For and Against are tied).
--
-- Setup: Supabase -> SQL Editor -> paste this file -> Run.
-- Then paste seed.sql for the 8 starting debates.
-- =====================================================================

set client_min_messages = warning;
-- ---------- Clean-up (lets you re-run the script) ----------
drop view if exists public.mod_log_public, public.activity_feed, public.profile_public, public.argument_feed, public.debate_feed, public.theme_trends cascade;
drop table if exists public.mod_log, public.moderator_codes, public.reports, public.deltas, public.argument_votes, public.stance_events, public.stances,
  public.arguments, public.debates, public.profiles cascade;
drop function if exists public._auth, public._check_text, public._rate, public.register_profile, public.update_profile,
  public.create_debate, public.post_argument, public.toggle_vote, public.set_stance, public.give_delta,
  public.report_content, public.delete_own, public.my_state, public.stance_history, public._slugify, public._auth_mod,
  public.become_moderator, public.mod_queue, public.mod_action, public.observatory, public.debate_breakdown cascade;

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key,
  secret_hash text,                                   -- null = demo profile (cannot be used to write)
  pseudo text not null unique check (char_length(pseudo) between 2 and 32),
  hue smallint not null default 20 check (hue between 0 and 359),
  bio text not null default '' check (char_length(bio) <= 280),
  role text not null default 'member' check (role in ('member', 'moderator')),
  generation text check (generation in ('genz', 'millennial', 'genx', 'senior')),   -- optional, self-declared
  region text check (char_length(region) <= 30),                                   -- optional governorate
  banned boolean not null default false,               -- blocked by a moderator: read-only
  created_at timestamptz not null default now()
);

create table public.debates (
  id text primary key,                                -- readable slug: "bac-25-percent"
  title text not null check (char_length(title) between 10 and 160),
  context text not null default '' check (char_length(context) <= 1500),
  theme text not null check (theme in ('education', 'society', 'economy', 'environment', 'culture', 'technology', 'sport', 'health')),
  author uuid references public.profiles (id) on delete set null,
  status text not null default 'open' check (status in ('open', 'closed')),
  summary text not null default '',
  sources jsonb not null default '[]',
  seed_pro int not null default 0,                    -- starting votes (demo data)
  seed_con int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  pinned boolean not null default false,               -- featured, chosen by a moderator
  sensitive boolean not null default false,            -- shows a "sensitive topic" notice
  seed_breakdown jsonb not null default '{}',          -- demo stances per generation: {"genz":[pro,con],...}
  created_at timestamptz not null default now()
);

create table public.arguments (
  id bigint generated always as identity primary key,
  debate_id text not null references public.debates (id) on delete cascade,
  parent_id bigint references public.arguments (id) on delete cascade,  -- not null = rebuttal of an argument
  side text not null check (side in ('pro', 'con')),
  body text not null check (char_length(body) between 20 and 1200),
  source_url text check (source_url is null or source_url ~ '^https?://'),
  author uuid references public.profiles (id) on delete set null,
  seed_votes int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.arguments (debate_id, created_at);
create index on public.arguments (author);

create table public.stances (                         -- a device's current stance on a debate
  debate_id text not null references public.debates (id) on delete cascade,
  voter uuid not null references public.profiles (id) on delete cascade,
  side text not null check (side in ('pro', 'con')),
  updated_at timestamptz not null default now(),
  primary key (debate_id, voter)
);

create table public.stance_events (                   -- history for the opinion curve
  id bigint generated always as identity primary key,
  debate_id text not null references public.debates (id) on delete cascade,
  delta_pro smallint not null,
  delta_con smallint not null,
  created_at timestamptz not null default now()
);
create index on public.stance_events (debate_id, created_at);

create table public.argument_votes (                  -- "Convincing"
  argument_id bigint not null references public.arguments (id) on delete cascade,
  voter uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (argument_id, voter)
);

create table public.deltas (                          -- "This argument changed my mind"
  argument_id bigint not null references public.arguments (id) on delete cascade,
  voter uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (argument_id, voter)
);

create table public.reports (
  target_type text not null check (target_type in ('debate', 'argument')),
  target_id text not null,
  reporter uuid not null references public.profiles (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (target_type, target_id, reporter)
);

create table public.moderator_codes (                 -- moderator invite codes (hashed)
  code_hash text primary key,
  label text not null default '',
  uses int not null default 0,
  created_at timestamptz not null default now()
);

create table public.mod_log (                         -- public moderation log
  id bigint generated always as identity primary key,
  moderator uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  note text not null default '' check (char_length(note) <= 1500),
  created_at timestamptz not null default now()
);

-- RLS everywhere, NO policies: direct access denied to the public.
alter table public.profiles enable row level security;
alter table public.debates enable row level security;
alter table public.arguments enable row level security;
alter table public.stances enable row level security;
alter table public.stance_events enable row level security;
alter table public.argument_votes enable row level security;
alter table public.deltas enable row level security;
alter table public.reports enable row level security;
alter table public.moderator_codes enable row level security;
alter table public.mod_log enable row level security;

-- ---------- Public views (read-only) ----------
create view public.debate_feed as
with s as (
  select debate_id,
         count(*) filter (where side = 'pro') as pro,
         count(*) filter (where side = 'con') as con
  from public.stances group by debate_id
), a as (
  select debate_id,
         count(*) filter (where parent_id is null) as arguments,
         count(*) filter (where parent_id is not null) as replies,
         count(*) filter (where created_at > now() - interval '48 hours') as args_48h,
         max(created_at) as last_argument_at
  from public.arguments where not hidden group by debate_id
), e as (
  select debate_id, count(*) as events_48h
  from public.stance_events where created_at > now() - interval '48 hours' group by debate_id
)
select d.id, d.title, d.context, d.theme, d.status, d.summary, d.sources, d.created_at, d.pinned, d.sensitive,
       d.author, p.pseudo as author_pseudo, p.hue as author_hue, p.role as author_role,
       d.seed_pro + coalesce(s.pro, 0) as pro,
       d.seed_con + coalesce(s.con, 0) as con,
       coalesce(a.arguments, 0) as arguments,
       coalesce(a.replies, 0) as replies,
       greatest(d.created_at, coalesce(a.last_argument_at, d.created_at)) as last_activity,
       -- Trending: recent activity (arguments x3, stance changes x1) damped by the debate's age.
       round(((coalesce(a.args_48h, 0) * 3 + coalesce(e.events_48h, 0) + 1)
         / power(extract(epoch from now() - d.created_at) / 3600 + 2, 0.6))::numeric, 4) as hot,
       -- Divided: 1 = perfect tie, 0 = unanimous.
       case when d.seed_pro + d.seed_con + coalesce(s.pro, 0) + coalesce(s.con, 0) = 0 then 0
            else round((1 - abs((d.seed_pro + coalesce(s.pro, 0)) - (d.seed_con + coalesce(s.con, 0)))::numeric
                 / (d.seed_pro + d.seed_con + coalesce(s.pro, 0) + coalesce(s.con, 0))), 4) end as divided
from public.debates d
left join public.profiles p on p.id = d.author
left join s on s.debate_id = d.id
left join a on a.debate_id = d.id
left join e on e.debate_id = d.id
where not d.hidden;

create view public.argument_feed as
select g.id, g.debate_id, g.parent_id, g.side, g.body, g.source_url, g.created_at,
       g.author, p.pseudo as author_pseudo, p.hue as author_hue, p.role as author_role,
       g.seed_votes + (select count(*) from public.argument_votes v where v.argument_id = g.id) as votes,
       (select count(*) from public.deltas x where x.argument_id = g.id) as deltas,
       (select count(*) from public.arguments r where r.parent_id = g.id and not r.hidden) as replies,
       d.title as debate_title
from public.arguments g
join public.debates d on d.id = g.debate_id and not d.hidden
left join public.profiles p on p.id = g.author
where not g.hidden;

create view public.profile_public as
select p.id, p.pseudo, p.hue, p.bio, p.role, p.banned, p.generation, p.region, p.created_at,
       (select count(*) from public.arguments a where a.author = p.id and not a.hidden) as arguments,
       (select count(*) from public.debates d where d.author = p.id and not d.hidden) as debates,
       (select count(*) from public.argument_votes v join public.arguments a on a.id = v.argument_id where a.author = p.id)
         + (select coalesce(sum(a.seed_votes), 0) from public.arguments a where a.author = p.id) as votes_received,
       (select count(*) from public.deltas x join public.arguments a on a.id = x.argument_id where a.author = p.id) as deltas_received
from public.profiles p;

create view public.activity_feed as        -- "Happening now"
select g.id, g.debate_id, d.title as debate_title, g.side, left(g.body, 180) as excerpt, g.parent_id,
       p.pseudo as author_pseudo, p.hue as author_hue, g.created_at
from public.arguments g
join public.debates d on d.id = g.debate_id and not d.hidden
left join public.profiles p on p.id = g.author
where not g.hidden
order by g.created_at desc
limit 50;

create view public.theme_trends as
select d.theme, count(*) as debates, sum(coalesce(x.n, 0)) as arguments_7d
from public.debates d
left join (select debate_id, count(*) as n from public.arguments
           where created_at > now() - interval '7 days' and not hidden group by debate_id) x on x.debate_id = d.id
where not d.hidden
group by d.theme;

create view public.mod_log_public as
select l.id, l.action, l.target_type, l.target_id, l.note, l.created_at, p.pseudo as moderator_pseudo, p.hue as moderator_hue,
       coalesce(d.title, ad.title) as debate_title, coalesce(d.id, a.debate_id) as debate_id
from public.mod_log l
left join public.profiles p on p.id = l.moderator
left join public.debates d on l.target_type = 'debate' and d.id = l.target_id
left join public.arguments a on l.target_type = 'argument' and a.id::text = l.target_id
left join public.debates ad on ad.id = a.debate_id
order by l.created_at desc
limit 100;

-- ---------- Internal functions ----------
create function public._auth(p_id uuid, p_secret text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or char_length(p_secret) < 32 then
    raise exception 'Invalid identity.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from profiles where id = p_id and secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')) then
    raise exception 'Unknown identity: please reload the page.' using errcode = 'P0001';
  end if;
  if exists (select 1 from profiles where id = p_id and banned) then
    raise exception 'This device has been blocked by moderators: read-only.' using errcode = 'P0001';
  end if;
end $$;

create function public._auth_mod(p_id uuid, p_secret text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform _auth(p_id, p_secret);
  if not exists (select 1 from profiles where id = p_id and role = 'moderator') then
    raise exception 'Moderators only.' using errcode = 'P0001';
  end if;
end $$;

-- Banned-words filter (short list, extend it).
create function public._check_text(p_text text) returns void
language plpgsql immutable set search_path = public as $$
begin
  if p_text ~* '\m(idiot|moron|stupid|retard|retarded|fuck|fucking|bitch|bastard|asshole|cunt|connard|salope|pute|zebi|nayek|9a7ba|kahba|miboun|ya7chi|hmar|bhim)\M' then
    raise exception 'Your text contains an insult. Attack the idea, not the person.' using errcode = 'P0001';
  end if;
end $$;

-- Rate limit: at most p_max rows created by this author within the window.
create function public._rate(p_table text, p_author uuid, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  execute format('select count(*) from %I where %I = $1 and created_at > now() - $2',
                 p_table, case when p_table in ('reports') then 'reporter' else 'author' end)
    into n using p_author, p_window;
  if n >= p_max then
    raise exception 'Slow down! Too many posts in a short time, try again in a few minutes.' using errcode = 'P0001';
  end if;
end $$;

create function public._slugify(p_text text) returns text
language sql immutable as $$
  select left(trim(both '-' from regexp_replace(lower(translate(p_text,
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ', 'aaaaaaceeeeiiiinooooouuuuyyoa')), '[^a-z0-9]+', '-', 'g')), 60)
$$;

-- ---------- Public RPCs ----------
create function public.register_profile(p_id uuid, p_secret text, p_pseudo text, p_hue int)
returns public.profile_public
language plpgsql security definer set search_path = public as $$
declare existing profiles;
begin
  select * into existing from profiles where id = p_id;
  if found then
    perform _auth(p_id, p_secret);
  else
    if p_secret is null or char_length(p_secret) < 32 then raise exception 'Secret too short.' using errcode = 'P0001'; end if;
    perform _check_text(p_pseudo);
    insert into profiles (id, secret_hash, pseudo, hue)
    values (p_id, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'),
            -- If the username is taken, add a suffix.
            case when exists (select 1 from profiles where lower(pseudo) = lower(trim(p_pseudo)))
                 then left(trim(p_pseudo), 26) || ' ' || (100 + floor(random() * 900))::int
                 else trim(p_pseudo) end,
            coalesce(p_hue, 20) % 360);
  end if;
  return (select pp from profile_public pp where pp.id = p_id);
end $$;

create function public.update_profile(p_id uuid, p_secret text, p_pseudo text, p_bio text, p_generation text, p_region text)
returns public.profile_public
language plpgsql security definer set search_path = public as $$
begin
  perform _auth(p_id, p_secret);
  perform _check_text(p_pseudo || ' ' || coalesce(p_bio, ''));
  if exists (select 1 from profiles where lower(pseudo) = lower(trim(p_pseudo)) and id <> p_id) then
    raise exception 'This username is already taken.' using errcode = 'P0001';
  end if;
  update profiles set pseudo = trim(p_pseudo), bio = coalesce(trim(p_bio), ''),
    generation = nullif(p_generation, ''), region = nullif(left(trim(coalesce(p_region, '')), 30), '') where id = p_id;
  return (select pp from profile_public pp where pp.id = p_id);
end $$;

create function public.create_debate(p_author uuid, p_secret text, p_title text, p_context text, p_theme text,
                                     p_side text, p_body text, p_source text, p_sensitive boolean)
returns text
language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  perform _auth(p_author, p_secret);
  perform _rate('debates', p_author, 3, interval '1 hour');
  perform _check_text(p_title || ' ' || coalesce(p_context, '') || ' ' || coalesce(p_body, ''));
  if trim(p_title) !~ '\?$' then
    raise exception 'A motion is phrased as a question (end it with "?").' using errcode = 'P0001';
  end if;
  v_id := _slugify(p_title);
  if exists (select 1 from debates where id = v_id) then
    v_id := left(v_id, 52) || '-' || substr(md5(random()::text), 1, 6);
  end if;
  insert into debates (id, title, context, theme, author, sensitive) values (v_id, trim(p_title), coalesce(trim(p_context), ''), p_theme, p_author, coalesce(p_sensitive, false));
  if p_body is not null and char_length(trim(p_body)) > 0 then
    if char_length(trim(p_body)) < 80 then raise exception 'The opening argument must be at least 80 characters.' using errcode = 'P0001'; end if;
    insert into arguments (debate_id, side, body, source_url, author)
    values (v_id, p_side, trim(p_body), nullif(trim(p_source), ''), p_author);
    insert into stances (debate_id, voter, side) values (v_id, p_author, p_side);
    insert into stance_events (debate_id, delta_pro, delta_con) values (v_id, (p_side = 'pro')::int, (p_side = 'con')::int);
  end if;
  return v_id;
end $$;

create function public.post_argument(p_author uuid, p_secret text, p_debate text, p_side text, p_body text,
                                     p_source text, p_parent bigint)
returns public.argument_feed
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_side text := p_side;
begin
  perform _auth(p_author, p_secret);
  perform _rate('arguments', p_author, 8, interval '10 minutes');
  perform _check_text(p_body);
  if exists (select 1 from debates where id = p_debate and (status = 'closed' or hidden)) then
    raise exception 'This debate is closed.' using errcode = 'P0001';
  end if;
  if p_parent is null and char_length(trim(p_body)) < 80 then
    raise exception 'An argument must be at least 80 characters.' using errcode = 'P0001';
  end if;
  if p_parent is not null then
    -- A rebuttal always defends the side opposite to its target.
    select case side when 'pro' then 'con' else 'pro' end into v_side from arguments where id = p_parent and debate_id = p_debate;
    if v_side is null then raise exception 'Argument not found.' using errcode = 'P0001'; end if;
  end if;
  insert into arguments (debate_id, parent_id, side, body, source_url, author)
  values (p_debate, p_parent, v_side, trim(p_body), nullif(trim(p_source), ''), p_author)
  returning id into v_id;
  return (select f from argument_feed f where f.id = v_id);
end $$;

create function public.toggle_vote(p_voter uuid, p_secret text, p_argument bigint)
returns json
language plpgsql security definer set search_path = public as $$
declare voted boolean;
begin
  perform _auth(p_voter, p_secret);
  if exists (select 1 from arguments where id = p_argument and author = p_voter) then
    raise exception 'You cannot vote for your own argument.' using errcode = 'P0001';
  end if;
  delete from argument_votes where argument_id = p_argument and voter = p_voter;
  voted := not found;
  if voted then insert into argument_votes (argument_id, voter) values (p_argument, p_voter); end if;
  return json_build_object('voted', voted, 'votes', (select votes from argument_feed where id = p_argument));
end $$;

create function public.set_stance(p_voter uuid, p_secret text, p_debate text, p_side text)
returns json
language plpgsql security definer set search_path = public as $$
declare old_side text;
begin
  perform _auth(p_voter, p_secret);
  if exists (select 1 from debates where id = p_debate and status = 'closed') then
    raise exception 'This debate is closed: votes are frozen.' using errcode = 'P0001';
  end if;
  select side into old_side from stances where debate_id = p_debate and voter = p_voter;
  if old_side is not distinct from p_side then return json_build_object('side', p_side); end if;
  if p_side is null then
    delete from stances where debate_id = p_debate and voter = p_voter;
  else
    insert into stances (debate_id, voter, side) values (p_debate, p_voter, p_side)
    on conflict (debate_id, voter) do update set side = excluded.side, updated_at = now();
  end if;
  insert into stance_events (debate_id, delta_pro, delta_con) values (
    p_debate,
    coalesce((p_side = 'pro')::int, 0) - coalesce((old_side = 'pro')::int, 0),
    coalesce((p_side = 'con')::int, 0) - coalesce((old_side = 'con')::int, 0));
  return (select json_build_object('side', p_side, 'pro', pro, 'con', con) from debate_feed where id = p_debate);
end $$;

create function public.give_delta(p_voter uuid, p_secret text, p_argument bigint)
returns json
language plpgsql security definer set search_path = public as $$
declare v_debate text; v_side text;
begin
  perform _auth(p_voter, p_secret);
  select debate_id, side into v_debate, v_side from arguments where id = p_argument and not hidden;
  if v_debate is null then raise exception 'Argument not found.' using errcode = 'P0001'; end if;
  if exists (select 1 from arguments where id = p_argument and author = p_voter) then
    raise exception 'You cannot convince yourself.' using errcode = 'P0001';
  end if;
  insert into deltas (argument_id, voter) values (p_argument, p_voter) on conflict do nothing;
  -- Changing your mind = joining the argument's side.
  perform set_stance(p_voter, p_secret, v_debate, v_side);
  return json_build_object('deltas', (select deltas from argument_feed where id = p_argument), 'side', v_side);
end $$;

create function public.report_content(p_reporter uuid, p_secret text, p_type text, p_id text, p_reason text)
returns json
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform _auth(p_reporter, p_secret);
  perform _rate('reports', p_reporter, 20, interval '1 hour');
  insert into reports (target_type, target_id, reporter, reason) values (p_type, p_id, p_reporter, left(coalesce(p_reason, ''), 200))
  on conflict do nothing;
  select count(*) into n from reports where target_type = p_type and target_id = p_id;
  if p_type = 'argument' then
    update arguments set reports = n, hidden = (n >= 3) where id = p_id::bigint;
  else
    update debates set reports = n, hidden = (n >= 3) where id = p_id;
  end if;
  return json_build_object('reports', n, 'hidden', n >= 3);
end $$;

create function public.delete_own(p_author uuid, p_secret text, p_type text, p_id text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform _auth(p_author, p_secret);
  if p_type = 'argument' then
    update arguments set hidden = true where id = p_id::bigint and author = p_author;
  else
    update debates set hidden = true where id = p_id and author = p_author;
  end if;
  return found;
end $$;

-- Personal state on a debate (stance, votes, deltas): requires the secret.
create function public.my_state(p_voter uuid, p_secret text, p_debate text)
returns json
language plpgsql security definer set search_path = public as $$
begin
  perform _auth(p_voter, p_secret);
  return json_build_object(
    'side', (select side from stances where debate_id = p_debate and voter = p_voter),
    'votes', coalesce((select json_agg(v.argument_id) from argument_votes v join arguments a on a.id = v.argument_id
                        where v.voter = p_voter and a.debate_id = p_debate), '[]'::json),
    'deltas', coalesce((select json_agg(x.argument_id) from deltas x join arguments a on a.id = x.argument_id
                         where x.voter = p_voter and a.debate_id = p_debate), '[]'::json));
end $$;

-- Opinion curve: cumulative For/Against per day over 14 days.
create function public.stance_history(p_debate text)
returns table (day date, pro bigint, con bigint)
language sql stable security definer set search_path = public as $$
  with days as (select generate_series(current_date - 13, current_date, interval '1 day')::date as day),
       base as (select seed_pro, seed_con from debates where id = p_debate)
  select days.day,
         (select seed_pro from base) + coalesce((select sum(delta_pro) from stance_events e where e.debate_id = p_debate and e.created_at::date <= days.day), 0),
         (select seed_con from base) + coalesce((select sum(delta_con) from stance_events e where e.debate_id = p_debate and e.created_at::date <= days.day), 0)
  from days order by days.day
$$;

-- Stances per generation and per region (only from people who chose to share them).
create function public.debate_breakdown(p_debate text)
returns json
language sql stable security definer set search_path = public as $$
  with g as (
    select k as generation, (v->>0)::int as pro, (v->>1)::int as con
    from debates, jsonb_each(seed_breakdown) as e(k, v) where id = p_debate
    union all
    select p.generation, (s.side = 'pro')::int, (s.side = 'con')::int
    from stances s join profiles p on p.id = s.voter where s.debate_id = p_debate and p.generation is not null
  ), r as (
    select p.region, count(*) filter (where s.side = 'pro') as pro, count(*) filter (where s.side = 'con') as con
    from stances s join profiles p on p.id = s.voter where s.debate_id = p_debate and p.region is not null
    group by p.region
  )
  select json_build_object(
    'generations', (select coalesce(json_agg(x order by array_position(array['genz','millennial','genx','senior'], x.generation)), '[]')
                    from (select generation, sum(pro) as pro, sum(con) as con from g group by generation) x),
    'regions', (select coalesce(json_agg(r order by r.pro + r.con desc), '[]') from r))
$$;

-- ---------- Moderation ----------
create function public.become_moderator(p_id uuid, p_secret text, p_code text)
returns public.profile_public
language plpgsql security definer set search_path = public as $$
declare h text := encode(sha256(convert_to(upper(trim(p_code)), 'UTF8')), 'hex');
begin
  perform _auth(p_id, p_secret);
  if not exists (select 1 from moderator_codes where code_hash = h) then
    perform pg_sleep(1);                              -- slows down guessing
    raise exception 'Invalid moderator code.' using errcode = 'P0001';
  end if;
  update moderator_codes set uses = uses + 1 where code_hash = h;
  update profiles set role = 'moderator' where id = p_id;
  insert into mod_log (moderator, action, target_type, target_id, note) values (p_id, 'new_moderator', 'profile', p_id::text, '');
  return (select pp from profile_public pp where pp.id = p_id);
end $$;

-- Queue: reported content (including hidden) with reasons.
create function public.mod_queue(p_id uuid, p_secret text)
returns json
language plpgsql security definer set search_path = public as $$
begin
  perform _auth_mod(p_id, p_secret);
  return coalesce((select json_agg(q order by q.reports desc, q.created_at desc) from (
    select 'argument' as target_type, a.id::text as target_id, a.body as content, a.side, a.hidden, a.reports, a.created_at,
           a.debate_id, d.title as debate_title, p.pseudo as author_pseudo, p.id as author_id, p.banned as author_banned,
           (select json_agg(r.reason) from reports r where r.target_type = 'argument' and r.target_id = a.id::text) as reasons
    from arguments a join debates d on d.id = a.debate_id left join profiles p on p.id = a.author
    where a.reports > 0
    union all
    select 'debate', d.id, d.title || coalesce(E'\n' || nullif(d.context, ''), ''), null, d.hidden, d.reports, d.created_at,
           d.id, d.title, p.pseudo, p.id, p.banned,
           (select json_agg(r.reason) from reports r where r.target_type = 'debate' and r.target_id = d.id)
    from debates d left join profiles p on p.id = d.author
    where d.reports > 0
  ) q), '[]'::json);
end $$;

-- Every moderation action goes through here and is logged publicly.
create function public.mod_action(p_id uuid, p_secret text, p_action text, p_type text, p_target text, p_note text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform _auth_mod(p_id, p_secret);
  if p_action in ('hide', 'restore', 'dismiss') then
    if p_type = 'argument' then
      update arguments set hidden = (p_action = 'hide'),
             reports = case when p_action = 'hide' then reports else 0 end where id = p_target::bigint;
    else
      update debates set hidden = (p_action = 'hide'),
             reports = case when p_action = 'hide' then reports else 0 end where id = p_target;
    end if;
    if p_action <> 'hide' then delete from reports where target_type = p_type and target_id = p_target; end if;
  elsif p_action in ('close', 'reopen') then
    update debates set status = case p_action when 'close' then 'closed' else 'open' end where id = p_target;
  elsif p_action in ('pin', 'unpin') then
    update debates set pinned = (p_action = 'pin') where id = p_target;
  elsif p_action = 'summary' then
    perform _check_text(p_note);
    update debates set summary = trim(p_note) where id = p_target;
  elsif p_action in ('ban', 'unban') then
    if p_target::uuid = p_id then raise exception 'You cannot block yourself.' using errcode = 'P0001'; end if;
    update profiles set banned = (p_action = 'ban') where id = p_target::uuid and role <> 'moderator';
  else
    raise exception 'Unknown action.' using errcode = 'P0001';
  end if;
  insert into mod_log (moderator, action, target_type, target_id, note)
  values (p_id, p_action, p_type, p_target, case when p_action = 'summary' then '' else left(coalesce(p_note, ''), 300) end);
  return found;
end $$;

-- ---------- Observatory: aggregated, anonymous data ----------
create function public.observatory()
returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'totals', json_build_object(
      'debates', (select count(*) from debates where not hidden),
      'arguments', (select count(*) from arguments where not hidden and parent_id is null),
      'rebuttals', (select count(*) from arguments where not hidden and parent_id is not null),
      'participants', (select count(*) from profiles where secret_hash is not null),
      'opinions', (select sum(pro + con) from debate_feed),
      'mind_changes', (select count(*) from deltas),
      'with_source', (select count(*) from arguments where not hidden and source_url is not null)),
    'themes', (select json_agg(t order by t.theme) from (
      select theme, count(*) as debates, sum(pro) as pro, sum(con) as con, sum(arguments + replies) as contributions
      from debate_feed group by theme) t),
    'convincing', (select coalesce(json_agg(c), '[]') from (
      select id, debate_id, debate_title, side, left(body, 220) as excerpt, author_pseudo, deltas, votes
      from argument_feed order by deltas desc, votes desc limit 8) c),
    'shifts', (select coalesce(json_agg(s), '[]') from (
      select d.id, d.title, count(x.*) as mind_changes,
             round(count(x.*)::numeric / greatest(d.pro + d.con, 1) * 100, 2) as rate
      from debate_feed d left join arguments a on a.debate_id = d.id left join deltas x on x.argument_id = a.id
      group by d.id, d.title, d.pro, d.con, d.divided order by count(x.*) desc, d.divided desc limit 8) s),
    'generation_gap', (select coalesce(json_agg(gg order by gg.gap desc), '[]') from (
      select d.id, d.title,
             round(100.0 * ((d.seed_breakdown->'genz'->>0)::int) / greatest((d.seed_breakdown->'genz'->>0)::int + (d.seed_breakdown->'genz'->>1)::int, 1)) as genz_pro,
             round(100.0 * ((d.seed_breakdown->'senior'->>0)::int + (d.seed_breakdown->'genx'->>0)::int)
               / greatest((d.seed_breakdown->'senior'->>0)::int + (d.seed_breakdown->'senior'->>1)::int + (d.seed_breakdown->'genx'->>0)::int + (d.seed_breakdown->'genx'->>1)::int, 1)) as older_pro,
             abs(round(100.0 * ((d.seed_breakdown->'genz'->>0)::int) / greatest((d.seed_breakdown->'genz'->>0)::int + (d.seed_breakdown->'genz'->>1)::int, 1))
               - round(100.0 * ((d.seed_breakdown->'senior'->>0)::int + (d.seed_breakdown->'genx'->>0)::int)
               / greatest((d.seed_breakdown->'senior'->>0)::int + (d.seed_breakdown->'senior'->>1)::int + (d.seed_breakdown->'genx'->>0)::int + (d.seed_breakdown->'genx'->>1)::int, 1))) as gap
      from debates d where not d.hidden and d.seed_breakdown ? 'genz' order by gap desc limit 6) gg),
    'divided', (select coalesce(json_agg(v), '[]') from (
      select id, title, pro, con, divided from debate_feed where pro + con >= 5 order by divided desc limit 5) v),
    'generated_at', now())
$$;

-- ---------- Grants ----------
-- Supabase grants anon everything on public by default: revoke it.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.debate_feed, public.argument_feed, public.profile_public, public.activity_feed, public.theme_trends,
  public.mod_log_public
  to anon, authenticated;
grant execute on function
  public.register_profile(uuid, text, text, int),
  public.update_profile(uuid, text, text, text, text, text),
  public.debate_breakdown(text),
  public.create_debate(uuid, text, text, text, text, text, text, text, boolean),
  public.post_argument(uuid, text, text, text, text, text, bigint),
  public.toggle_vote(uuid, text, bigint),
  public.set_stance(uuid, text, text, text),
  public.give_delta(uuid, text, bigint),
  public.report_content(uuid, text, text, text, text),
  public.delete_own(uuid, text, text, text),
  public.my_state(uuid, text, text),
  public.stance_history(text),
  public.become_moderator(uuid, text, text),
  public.mod_queue(uuid, text),
  public.mod_action(uuid, text, text, text, text, text),
  public.observatory()
  to anon, authenticated;

-- Demo moderator code "HIWAR-MOD-2026": change it before a real launch.
-- Add a code:  insert into public.moderator_codes (code_hash, label)
--                    values (encode(sha256(convert_to('MON-CODE', 'UTF8')), 'hex'), 'ESC Sfax debate club');
-- Remove this one: delete from public.moderator_codes where label like 'Demo%';
insert into public.moderator_codes (code_hash, label)
values (encode(sha256(convert_to('HIWAR-MOD-2026', 'UTF8')), 'hex'), 'Demo: change me');
