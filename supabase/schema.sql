-- CodeFarm 3D: cuentas, partidas y panel de administración.
-- Pégalo entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
--
-- Nadie lee ni escribe las tablas directamente: todo pasa por las funciones del final,
-- que solo dejan a cada jugador tocar su partida y al administrador consultar las demás.
-- De los demás, un jugador solo ve lo que enseñan el muro, el reto y la liga, y solo de
-- quien ha elegido aparecer.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists public.saves (
  user_id uuid primary key references public.profiles on delete cascade,
  data jsonb not null,
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);
-- Segundos jugados cada día (hora UTC).
create table if not exists public.playtime (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  seconds integer not null default 0,
  primary key (user_id, day)
);
-- Lo que consigue cada jugador, con la fecha en que llegó por primera vez.
create table if not exists public.events (
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null, -- los valores admitidos están más abajo, en events_kind_check
  item text not null,
  at timestamptz not null default now(),
  primary key (user_id, kind, item)
);
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

-- Lo que ven los demás. Sin alias no se aparece en ningún sitio; hidden lo pone un administrador.
alter table public.profiles add column if not exists alias text;
alter table public.profiles add column if not exists phrase text;
alter table public.profiles add column if not exists hidden boolean not null default false;
create unique index if not exists profiles_alias on public.profiles (lower(alias));
-- 'star' es cada estrella con su fecha ('7_2': misión 7, estrella de los ciclos). Da puntos en la liga.
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('mission', 'star', 'challenge', 'purchase', 'achievement'));
create index if not exists events_by_item on public.events (kind, item);
-- Mejores marcas. En las misiones, ciclos y líneas por separado; en el reto, las de un mismo programa.
create table if not exists public.marks (
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('mission', 'daily')),
  item text not null,
  ticks integer not null,
  lines integer not null,
  at timestamptz not null default now(),
  primary key (user_id, kind, item)
);
create index if not exists marks_by_item on public.marks (kind, item);
-- Ligas: cada semana (lunes, hora UTC), el grupo de cada jugador y la división en la que juega.
create table if not exists public.leagues (
  week date not null,
  user_id uuid not null references public.profiles on delete cascade,
  tier integer not null check (tier between 1 and 5),
  pool integer not null, -- división del grupo, o 0 si mezcla todas porque juega poca gente
  grp integer not null,
  at timestamptz not null default now(),
  primary key (week, user_id)
);
create index if not exists leagues_by_group on public.leagues (week, grp);

alter table public.marks enable row level security;
alter table public.leagues enable row level security;
revoke all on public.marks, public.leagues from anon, authenticated;
alter table public.profiles enable row level security;
alter table public.saves enable row level security;
alter table public.playtime enable row level security;
alter table public.events enable row level security;
alter table public.admins enable row level security;
revoke all on public.profiles, public.saves, public.playtime, public.events, public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Lista de textos de un JSON que puede venir mal formado.
create or replace function public.json_ids(value jsonb) returns setof text
language sql immutable set search_path = '' as $$
  select distinct e #>> '{}' from jsonb_array_elements(case when jsonb_typeof(value) = 'array' then value else '[]' end) e
  where jsonb_typeof(e) = 'string' and e #>> '{}' ~ '^[A-Za-z0-9_]{1,30}$' limit 100;
$$;

-- Estrellas de cada misión: 1 completar, 2 ciclos, 4 líneas.
create or replace function public.mission_stars(data jsonb) returns table (mission integer, stars integer)
language sql immutable set search_path = '' as $$
  select n::integer, (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1)
  from (
    select n, (e #>> '{}')::integer bits
    from jsonb_array_elements(case when jsonb_typeof(data -> 'stars') = 'array' then data -> 'stars' else '[]' end) with ordinality x(e, n)
    where e #>> '{}' in ('1', '3', '5', '7') and n <= 100
  ) s;
$$;

-- Las mismas estrellas, una a una: '7_1', '7_2', '7_4'.
create or replace function public.star_ids(data jsonb) returns setof text
language sql immutable set search_path = '' as $$
  select n || '_' || b
  from (
    select n, (e #>> '{}')::integer bits
    from jsonb_array_elements(case when jsonb_typeof(data -> 'stars') = 'array' then data -> 'stars' else '[]' end) with ordinality x(e, n)
    where e #>> '{}' in ('1', '3', '5', '7') and n <= 100
  ) s, unnest(array[1, 2, 4]) b
  where bits & b > 0;
$$;
-- Las estrellas de antes de que hubiera ligas no cuentan para la semana en curso.
insert into public.events (user_id, kind, item, at)
select s.user_id, 'star', id, s.updated_at - interval '7 days' from public.saves s, public.star_ids(s.data) id
on conflict do nothing;

-- Marcas de cada misión superada: [[ciclos, líneas], null, ...].
create or replace function public.mission_marks(data jsonb) returns table (mission integer, ticks integer, lines integer)
language sql immutable set search_path = '' as $$
  select m.n::integer, (m.e ->> 0)::integer, (m.e ->> 1)::integer
  from jsonb_array_elements(case when jsonb_typeof(data -> 'marks') = 'array' then data -> 'marks' else '[]' end) with ordinality m(e, n)
  where jsonb_typeof(e) = 'array' and e ->> 0 ~ '^[1-9][0-9]{0,5}$' and e ->> 1 ~ '^[1-9][0-9]{0,3}$'
    and n in (select s.mission from public.mission_stars(data) s);
$$;

-- Mejor racha de retos. En una racha, la fecha menos su posición es siempre la misma.
create or replace function public.best_streak(p_user uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce(max(n), 0) from (
    select count(*) n from (
      select item::date - row_number() over (order by item)::integer run
      from public.events where user_id = p_user and kind = 'challenge') r group by run) g;
$$;

-- Lunes de la semana en curso (UTC).
create or replace function public.this_week() returns date
language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'utc')::date;
$$;

-- Tabla de un grupo de la liga. Los puntos se calculan al consultarla:
--   5 por estrella nueva, con un tope de 100 a la semana;
--   20 por reto diario y hasta 10 más según a cuántos se gane en ciclos ese día.
-- moved: 1 sube de división, -1 baja. Suben un tercio (10 como mucho) y baja un sexto (5 como mucho).
create or replace function public.league_table(p_week date, p_grp integer)
returns table (user_id uuid, alias text, tier integer, points integer, place integer, size integer, moved integer)
language sql stable set search_path = '' as $$
  with members as (
    select l.user_id, p.alias, l.tier, l.at from public.leagues l join public.profiles p on p.id = l.user_id
    where l.week = p_week and l.grp = p_grp and p.alias is not null and not p.hidden
  ), bonus as (
    select m.user_id, m.item, floor(10 * percent_rank() over (partition by m.item order by m.ticks desc, m.lines desc))::integer extra
    from public.marks m join public.profiles p on p.id = m.user_id
    where m.kind = 'daily' and not p.hidden and m.item between p_week::text and (p_week + 6)::text
  ), scored as (
    select m.*,
      least(100, 5 * (select count(*) from public.events e where e.user_id = m.user_id and e.kind = 'star'
        and e.at >= p_week::timestamp at time zone 'utc' and e.at < (p_week + 7)::timestamp at time zone 'utc'))::integer
      + (select coalesce(sum(20 + coalesce(b.extra, 0)), 0) from public.events e left join bonus b on b.user_id = e.user_id and b.item = e.item
        where e.user_id = m.user_id and e.kind = 'challenge' and e.item between p_week::text and (p_week + 6)::text)::integer points
    from members m
  ), ranked as (
    -- A igualdad de puntos, va delante quien empezó antes a puntuar esa semana.
    select s.*, (row_number() over (order by s.points desc, s.at, s.user_id))::integer place, (count(*) over ())::integer size from scored s
  )
  select r.user_id, r.alias, r.tier, r.points, r.place, r.size,
    case when r.points > 0 and r.tier < 5 and r.place <= least(10, r.size / 3) then 1
         when r.tier > 1 and r.place > r.size - least(5, r.size / 6) then -1 else 0 end
  from ranked r;
$$;

-- División que toca a un jugador: la de su última liga, más lo que subió o bajó.
create or replace function public.league_tier(p_user uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce((
    select l.tier + coalesce((select t.moved from public.league_table(l.week, l.grp) t where t.user_id = p_user), 0)
    from public.leagues l where l.user_id = p_user and l.week < public.this_week() order by l.week desc limit 1), 1);
$$;

-- Mete al jugador en un grupo de la semana en cuanto consigue su primer punto.
create or replace function public.league_join(p_user uuid) returns void
language plpgsql set search_path = '' as $$
declare
  w date := public.this_week();
  t integer;
  g integer;
  mixed integer;
begin
  if exists (select 1 from public.leagues where week = w and user_id = p_user)
    or not exists (select 1 from public.profiles where id = p_user and alias is not null and not hidden)
    or not exists (select 1 from public.events where user_id = p_user and (
      (kind = 'star' and at >= w::timestamp at time zone 'utc') or (kind = 'challenge' and item between w::text and (w + 6)::text)))
  then return; end if;
  -- De uno en uno: dos altas a la vez no pueden pasar un grupo de 30.
  perform pg_advisory_xact_lock(hashtext('codefarm.leagues'));
  t := public.league_tier(p_user);
  -- Con 30 jugadores o menos la semana pasada, todas las divisiones comparten grupo.
  select case when count(*) <= 30 then 0 else t end into mixed from public.leagues where week = w - 7;
  select l.grp into g from public.leagues l where l.week = w and l.pool = mixed group by l.grp having count(*) < 30 order by l.grp limit 1;
  if g is null then select coalesce(max(l.grp), 0) + 1 into g from public.leagues l where l.week = w; end if;
  insert into public.leagues (week, user_id, tier, pool, grp) values (w, p_user, t, mixed, g) on conflict do nothing;
end $$;

-- Perfil y partida del jugador que ha entrado. Crea el perfil la primera vez.
create or replace function public.load_game() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  account auth.users;
  result jsonb;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into account from auth.users where id = me;
  -- La sesión de una cuenta dada de baja sigue siendo válida un rato.
  if not found then raise exception 'account deleted' using errcode = '55000'; end if;
  insert into public.profiles (id, name) values (me, left(coalesce(
    nullif(btrim(account.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(account.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(account.email, '@', 1), ''), 'NEO'), 40))
  on conflict (id) do nothing;
  select jsonb_build_object(
    'name', p.name, 'admin', public.is_admin(), 'data', s.data, 'rev', coalesce(s.rev, 0), 'updated_at', s.updated_at,
    'seconds', (select coalesce(sum(t.seconds), 0) from public.playtime t where t.user_id = me))
  into result from public.profiles p left join public.saves s on s.user_id = p.id where p.id = me;
  return result;
end $$;

-- Guarda la partida. p_rev es la versión que tenía el jugador: si otro ordenador
-- ha guardado después, no se pisa nada y se devuelve la partida más nueva.
create or replace function public.save_game(p_data jsonb, p_rev integer, p_seconds integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  seen timestamptz;
  saved public.saves;
  played integer;
  won text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 300000 then
    raise exception 'invalid save' using errcode = '22023';
  end if;
  -- El bloqueo del perfil ordena los guardados simultáneos del mismo jugador.
  select last_seen into seen from public.profiles where id = me for update;
  if not found then raise exception 'load the game first' using errcode = '55000'; end if;
  select * into saved from public.saves where user_id = me;
  if found and saved.rev <> coalesce(p_rev, 0) and saved.data <> p_data then
    return jsonb_build_object('conflict', true, 'data', saved.data, 'rev', saved.rev, 'updated_at', saved.updated_at);
  end if;
  insert into public.saves as s (user_id, data) values (me, p_data)
  on conflict (user_id) do update set data = excluded.data, rev = s.rev + 1, updated_at = now()
  returning * into saved;

  -- No se puede haber jugado más tiempo del que ha pasado desde el último guardado.
  played := least(greatest(coalesce(p_seconds, 0), 0), extract(epoch from now() - seen)::integer, 86400);
  update public.profiles set last_seen = now() where id = me;
  if played > 0 then
    insert into public.playtime as t (user_id, day, seconds) values (me, (now() at time zone 'utc')::date, played)
    on conflict (user_id, day) do update set seconds = least(t.seconds + excluded.seconds, 86400);
  end if;

  insert into public.events (user_id, kind, item)
  select me, 'mission', mission::text from public.mission_stars(p_data)
  union all select me, 'star', id from public.star_ids(p_data) id
  union all select me, 'purchase', id from public.json_ids(p_data #> '{yard,items}') id
  union all select me, 'achievement', id from public.json_ids(p_data -> 'achievements') id
  on conflict do nothing;
  -- El reto solo cuenta en su día (con margen por los husos horarios): adelantar el reloj no sirve.
  won := p_data #>> '{yard,won}';
  if won in (select to_char((now() at time zone 'utc')::date + d, 'YYYY-MM-DD') from generate_series(-1, 1) d) then
    insert into public.events (user_id, kind, item) values (me, 'challenge', won) on conflict do nothing;
    if p_data #>> '{mark,day}' = won and p_data #>> '{mark,ticks}' ~ '^[1-9][0-9]{0,5}$' and p_data #>> '{mark,lines}' ~ '^[1-9][0-9]{0,3}$' then
      insert into public.marks as k (user_id, kind, item, ticks, lines)
      values (me, 'daily', won, (p_data #>> '{mark,ticks}')::integer, (p_data #>> '{mark,lines}')::integer)
      on conflict (user_id, kind, item) do update set ticks = excluded.ticks, lines = excluded.lines, at = now()
      where (excluded.ticks, excluded.lines) < (k.ticks, k.lines);
    end if;
  end if;
  insert into public.marks as k (user_id, kind, item, ticks, lines)
  select me, 'mission', m.mission::text, m.ticks, m.lines from public.mission_marks(p_data) m
  on conflict (user_id, kind, item) do update set ticks = least(k.ticks, excluded.ticks), lines = least(k.lines, excluded.lines), at = now()
  where excluded.ticks < k.ticks or excluded.lines < k.lines;
  -- Un fallo en la liga no puede impedir que se guarde la partida.
  begin
    perform public.league_join(me);
  exception when others then
    raise warning 'league_join: %', sqlerrm;
  end;
  return jsonb_build_object('conflict', false, 'rev', saved.rev);
end $$;

-- Clasificación completa. Solo para administradores.
create or replace function public.admin_board() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(b)), '[]') from (
    select p.id, p.name, u.email, p.created_at, p.last_seen, p.alias, p.phrase, p.hidden,
      exists (select 1 from public.admins a where a.user_id = p.id) admin,
      (select coalesce(sum(m.stars), 0) from public.mission_stars(s.data) m) stars,
      (select count(*) from public.mission_stars(s.data)) missions,
      (select count(*) from public.events e where e.user_id = p.id and e.kind = 'challenge') challenges,
      public.best_streak(p.id) streak,
      (select count(*) from public.events e where e.user_id = p.id and e.kind = 'purchase') purchases,
      (select count(*) from public.events e where e.user_id = p.id and e.kind = 'achievement') achievements,
      (select coalesce(sum(t.seconds), 0) from public.playtime t where t.user_id = p.id) seconds
    from public.profiles p join auth.users u on u.id = p.id left join public.saves s on s.user_id = p.id
  ) b);
end $$;

-- Detalle de un jugador. Solo para administradores.
create or replace function public.admin_player(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'item', item, 'at', at) order by at desc, item), '[]') from public.events where user_id = p_id),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'seconds', seconds) order by day desc), '[]') from public.playtime where user_id = p_id),
    'stars', (select coalesce(jsonb_object_agg(m.mission, m.stars), '{}') from public.saves s, public.mission_stars(s.data) m where s.user_id = p_id));
end $$;

-- Da de baja a un jugador: borra la cuenta y, en cascada, todos sus datos. Solo para
-- administradores, que no se pueden borrar entre ellos ni a sí mismos.
create or replace function public.admin_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if exists (select 1 from public.admins where user_id = p_id) then
    raise exception 'administrators cannot be deleted' using errcode = '22023';
  end if;
  delete from auth.users where id = p_id;
end $$;

-- Quita a un jugador del muro, el reto y la liga, o lo devuelve. Solo para administradores.
create or replace function public.admin_hide(p_id uuid, p_hidden boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  update public.profiles set hidden = coalesce(p_hidden, true) where id = p_id;
end $$;

-- Quién ha acabado la campaña, cuándo y en qué puesto. Cuenta también a quien no aparece,
-- para que el puesto no cambie cuando otro firme más tarde.
create or replace function public.finishers() returns table (user_id uuid, at timestamptz, place bigint)
language sql stable set search_path = '' as $$
  select f.user_id, f.at, row_number() over (order by f.at, f.user_id) from (
    select e.user_id, max(e.at) as at from public.events e
    where e.kind = 'mission' and e.item in (select n::text from generate_series(1, 25) n)
    group by e.user_id having count(*) = 25) f;
$$;

-- Lo que el jugador enseña de sí mismo.
create or replace function public.fame_card() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return (select jsonb_build_object('alias', p.alias, 'phrase', p.phrase, 'hidden', p.hidden,
    'finished', exists (select 1 from public.finishers() f where f.user_id = me),
    -- Segundos que faltan para entrar en el muro (ver fame_wall).
    'wait', greatest(0, 600 - (select coalesce(sum(t.seconds), 0) from public.playtime t where t.user_id = me)))
    from public.profiles p where p.id = me);
end $$;

-- Elige alias y frase, o deja de aparecer si no hay alias. El mensaje del error dice qué falla.
create or replace function public.set_fame(p_alias text, p_phrase text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  -- Caracteres de control, invisibles o que cambian el sentido del texto.
  odd text := '[[:cntrl:]\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]';
  new_alias text := nullif(regexp_replace(btrim(coalesce(p_alias, '')), '\s+', ' ', 'g'), '');
  new_phrase text := nullif(regexp_replace(btrim(coalesce(p_phrase, '')), '\s+', ' ', 'g'), '');
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if new_alias is null then
    update public.profiles set alias = null, phrase = null where id = me;
    return public.fame_card();
  end if;
  if length(new_alias) not between 2 and 20 or new_alias ~ odd or new_alias ~ '[@/<>]' then
    raise exception 'alias' using errcode = '22023';
  end if;
  -- Ni enlaces ni correos: la frase la leen desconocidos. El 8205 une emojis, como el de granjero.
  if length(new_phrase) > 80 or replace(new_phrase, chr(8205), '') ~ odd or new_phrase ~* '(://|www\.|@|[[:alnum:]]\.(com|net|org|io|es|fr|pt|gg|me|tv|app|xyz)\M)' then
    raise exception 'phrase' using errcode = '22023';
  end if;
  begin
    update public.profiles set alias = new_alias, phrase = new_phrase where id = me;
  exception when unique_violation then
    raise exception 'taken' using errcode = '22023';
  end;
  perform public.league_join(me);
  return public.fame_card();
end $$;

-- Muro de la fama: quien ha acabado la campaña, del último en llegar al primero. Pide
-- diez minutos de juego con la cuenta: una partida inventada no entra al momento.
create or replace function public.fame_wall() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(w) order by w.place desc), '[]') from (
    select f.place, f.at, p.alias, p.phrase, p.id = me me, s.data -> 'paint' paint,
      (select coalesce(sum(m.stars), 0) from public.mission_stars(s.data) m) stars,
      public.best_streak(p.id) streak
    from public.finishers() f join public.profiles p on p.id = f.user_id left join public.saves s on s.user_id = p.id
    where p.alias is not null and not p.hidden
      and (select coalesce(sum(t.seconds), 0) from public.playtime t where t.user_id = p.id) >= 600
    order by f.place desc limit 100) w);
end $$;

-- Reto de un día: los 50 mejores y la marca propia, aunque no se haya elegido aparecer.
create or replace function public.daily_board(p_day date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return (
    with solved as (
      select m.user_id, m.ticks, m.lines, m.at, p.alias from public.marks m join public.profiles p on p.id = m.user_id
      where m.kind = 'daily' and m.item = p_day::text and (not p.hidden or p.id = me)
    ), ranked as (
      select s.*, rank() over (order by s.ticks, s.lines) place from solved s
    )
    select jsonb_build_object(
      'total', (select count(*) from ranked),
      'mine', (select jsonb_build_object('place', r.place, 'ticks', r.ticks, 'lines', r.lines) from ranked r where r.user_id = me),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object('place', r.place, 'alias', r.alias, 'ticks', r.ticks, 'lines', r.lines, 'me', r.user_id = me,
        'paint', (select s.data -> 'paint' from public.saves s where s.user_id = r.user_id)) order by r.place, r.at), '[]')
        from (select * from ranked where alias is not null order by place, at limit 50) r)));
end $$;

-- Liga de la semana: el grupo del jugador y cómo le fue en la anterior.
create or replace function public.league_board() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  w date := public.this_week();
  mine public.leagues;
  prev public.leagues;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform public.league_join(me);
  select * into mine from public.leagues where week = w and user_id = me;
  select * into prev from public.leagues where week = w - 7 and user_id = me;
  return jsonb_build_object(
    'ends', (w + 7)::timestamp at time zone 'utc',
    'tier', coalesce(mine.tier, public.league_tier(me)),
    'rows', (select coalesce(jsonb_agg(jsonb_build_object('place', t.place, 'alias', t.alias, 'tier', t.tier, 'points', t.points, 'moved', t.moved, 'me', t.user_id = me,
        'paint', (select s.data -> 'paint' from public.saves s where s.user_id = t.user_id)) order by t.place), '[]')
      from public.league_table(w, mine.grp) t),
    'last', (select jsonb_build_object('place', t.place, 'size', t.size, 'moved', t.moved) from public.league_table(w - 7, prev.grp) t where t.user_id = me));
end $$;

-- Reparto anónimo de ciclos y líneas de una misión: [[valor, jugadores], ...].
-- Con menos de 5 jugadores solo dice cuántos hay.
create or replace function public.mission_histogram(p_mission integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return (
    with m as (
      select k.ticks, k.lines from public.marks k join public.profiles p on p.id = k.user_id
      where k.kind = 'mission' and k.item = p_mission::text and not p.hidden
    )
    select case when count(*) < 5 then jsonb_build_object('total', count(*)) else jsonb_build_object('total', count(*),
      'ticks', (select jsonb_agg(jsonb_build_array(v, n) order by v) from (select ticks v, count(*) n from m group by ticks) x),
      'lines', (select jsonb_agg(jsonb_build_array(v, n) order by v) from (select lines v, count(*) n from m group by lines) x)) end from m);
end $$;

revoke execute on function public.star_ids(jsonb), public.mission_marks(jsonb), public.best_streak(uuid), public.this_week(),
  public.league_table(date, integer), public.league_tier(uuid), public.league_join(uuid), public.finishers(), public.admin_hide(uuid, boolean),
  public.fame_card(), public.set_fame(text, text), public.fame_wall(), public.daily_board(date), public.league_board(),
  public.mission_histogram(integer) from public, anon, authenticated;
grant execute on function public.admin_hide(uuid, boolean), public.fame_card(), public.set_fame(text, text), public.fame_wall(),
  public.daily_board(date), public.league_board(), public.mission_histogram(integer) to authenticated;
revoke execute on function public.is_admin(), public.json_ids(jsonb), public.mission_stars(jsonb), public.load_game(),
  public.save_game(jsonb, integer, integer), public.admin_board(), public.admin_player(uuid), public.admin_delete(uuid) from public, anon, authenticated;
grant execute on function public.load_game(), public.save_game(jsonb, integer, integer), public.admin_board(), public.admin_player(uuid), public.admin_delete(uuid) to authenticated;

-- Para nombrar administradores: primero crea tu cuenta en el juego y después ejecuta
-- esta línea aparte, con tu correo y sin los guiones del principio:
-- insert into public.admins select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
