-- CodeFarm 3D: cuentas, partidas y panel de administración.
-- Pégalo entero en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
--
-- Nadie lee ni escribe las tablas directamente: todo pasa por las funciones del final,
-- que solo dejan a cada jugador tocar su partida y al administrador consultar las demás.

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
  kind text not null check (kind in ('mission', 'challenge', 'purchase', 'achievement')),
  item text not null,
  at timestamptz not null default now(),
  primary key (user_id, kind, item)
);
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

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
  union all select me, 'purchase', id from public.json_ids(p_data #> '{yard,items}') id
  union all select me, 'achievement', id from public.json_ids(p_data -> 'achievements') id
  on conflict do nothing;
  -- El reto solo cuenta en su día (con margen por los husos horarios): adelantar el reloj no sirve.
  won := p_data #>> '{yard,won}';
  if won in (select to_char((now() at time zone 'utc')::date + d, 'YYYY-MM-DD') from generate_series(-1, 1) d) then
    insert into public.events (user_id, kind, item) values (me, 'challenge', won) on conflict do nothing;
  end if;
  return jsonb_build_object('conflict', false, 'rev', saved.rev);
end $$;

-- Clasificación completa. Solo para administradores.
create or replace function public.admin_board() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(b)), '[]') from (
    select p.id, p.name, u.email, p.created_at, p.last_seen,
      exists (select 1 from public.admins a where a.user_id = p.id) admin,
      (select coalesce(sum(m.stars), 0) from public.mission_stars(s.data) m) stars,
      (select count(*) from public.mission_stars(s.data)) missions,
      (select count(*) from public.events e where e.user_id = p.id and e.kind = 'challenge') challenges,
      -- Días seguidos: en una racha, la fecha menos su posición es siempre la misma.
      (select coalesce(max(n), 0) from (
        select count(*) n from (
          select item::date - row_number() over (order by item)::integer run
          from public.events e where e.user_id = p.id and e.kind = 'challenge') r group by run) g) streak,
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

revoke execute on function public.is_admin(), public.json_ids(jsonb), public.mission_stars(jsonb), public.load_game(),
  public.save_game(jsonb, integer, integer), public.admin_board(), public.admin_player(uuid), public.admin_delete(uuid) from public, anon, authenticated;
grant execute on function public.load_game(), public.save_game(jsonb, integer, integer), public.admin_board(), public.admin_player(uuid), public.admin_delete(uuid) to authenticated;

-- Para nombrar administradores: primero crea tu cuenta en el juego y después ejecuta
-- esta línea aparte, con tu correo y sin los guiones del principio:
-- insert into public.admins select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
