-- Bingus: esquema inicial.
-- Los clientes solo leen las tablas (filtradas por RLS). Todo cambio pasa por
-- las funciones de más abajo, que comprueban las reglas del juego.

create schema if not exists privado;

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 30)
);

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 40),
  codigo text not null unique,
  administrador uuid not null references public.perfiles (id),
  creado_en timestamptz not null default now()
);

create table public.miembros (
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  unido_en timestamptz not null default now(),
  primary key (grupo_id, usuario_id)
);
create index miembros_usuario on public.miembros (usuario_id);

create table public.partidas (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 40),
  estado text not null default 'borrador' check (estado in ('borrador', 'activa', 'terminada')),
  -- 'bingo' si se completó el cartón, 'cerrada' si la cerró el administrador.
  final text check (final in ('bingo', 'cerrada')),
  linea_en timestamptz,
  linea_por uuid references public.perfiles (id) on delete set null,
  bingo_por uuid references public.perfiles (id) on delete set null,
  creada_en timestamptz not null default now(),
  empezada_en timestamptz,
  terminada_en timestamptz,
  -- Cambia con cada jugada: es lo que avisa en directo a los móviles.
  actualizada_en timestamptz not null default now(),
  check ((estado = 'terminada') = (final is not null))
);
create index partidas_grupo on public.partidas (grupo_id);
-- Como mucho una partida sin terminar (en preparación o en juego) por grupo.
create unique index partidas_una_abierta on public.partidas (grupo_id) where estado <> 'terminada';

create table public.casillas (
  partida_id uuid not null references public.partidas (id) on delete cascade,
  posicion smallint not null check (posicion between 0 and 15),
  texto text not null default '' check (char_length(texto) <= 60),
  marcada_por uuid references public.perfiles (id) on delete set null,
  marcada_en timestamptz,
  primary key (partida_id, posicion)
);

-- Ayudantes ------------------------------------------------------------------

create function privado.es_miembro(p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros
    where grupo_id = p_grupo and usuario_id = (select auth.uid())
  );
$$;

create function privado.es_administrador(p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupos
    where id = p_grupo and administrador = (select auth.uid())
  );
$$;

create function privado.comparte_grupo(p_usuario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros yo
    join public.miembros otro using (grupo_id)
    where yo.usuario_id = (select auth.uid()) and otro.usuario_id = p_usuario
  );
$$;

create function privado.ve_partida(p_partida uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.partidas p
    where p.id = p_partida
      and privado.es_miembro(p.grupo_id)
      and (p.estado <> 'borrador' or privado.es_administrador(p.grupo_id))
  );
$$;

-- Bloquea la partida para que dos jugadas simultáneas se apliquen en orden.
create function privado.bloquear_partida(p_partida uuid, p_estado text, p_solo_admin boolean)
returns public.partidas
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
begin
  select * into v from public.partidas where id = p_partida for update;
  if v.id is null or not privado.es_miembro(v.grupo_id) then
    raise exception 'No encontramos esa partida.';
  end if;
  if p_solo_admin and not privado.es_administrador(v.grupo_id) then
    raise exception 'Solo el administrador del grupo puede hacer eso.';
  end if;
  if v.estado <> p_estado then
    raise exception '%', case v.estado
      when 'borrador' then 'La partida todavía no ha empezado.'
      when 'activa' then 'La partida ya ha empezado.'
      else 'La partida ya ha terminado.' end;
  end if;
  return v;
end;
$$;

create function privado.hay_linea(p_partida uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with m as (
    select posicion / 4 as fila, posicion % 4 as columna
    from public.casillas where partida_id = p_partida and marcada_en is not null
  )
  select exists (select 1 from m group by fila having count(*) = 4)
      or exists (select 1 from m group by columna having count(*) = 4)
      or (select count(*) = 4 from m where fila = columna)
      or (select count(*) = 4 from m where fila + columna = 3);
$$;

create function privado.guardar_frases(p_partida uuid, p_frases text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(array_length(p_frases, 1), 0) <> 16 then
    raise exception 'El cartón tiene 16 casillas.';
  end if;
  if exists (select 1 from unnest(p_frases) f where char_length(trim(f)) > 60) then
    raise exception 'Cada frase puede tener 60 caracteres como máximo.';
  end if;
  insert into public.casillas (partida_id, posicion, texto)
  select p_partida, f.n - 1, coalesce(trim(f.texto), '')
  from unnest(p_frases) with ordinality as f (texto, n)
  on conflict (partida_id, posicion) do update set texto = excluded.texto;
end;
$$;

create function privado.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'nombre'), 30), ''), 'Jugador'));
  return new;
end;
$$;

create trigger al_registrarse after insert on auth.users
for each row execute function privado.crear_perfil();

-- Funciones que usa la app -----------------------------------------------------

create function public.crear_grupo(p_nombre text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  -- Sin caracteres que se confundan al dictarlos (0/O, 1/I/L).
  letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  v_codigo text;
  v_id uuid;
begin
  if char_length(trim(coalesce(p_nombre, ''))) not between 1 and 40 then
    raise exception 'El nombre del grupo debe tener entre 1 y 40 caracteres.';
  end if;
  loop
    -- Los bytes 0-5 y 9-15 de un UUID v4 son aleatorios.
    bytes := uuid_send(gen_random_uuid()) ;
    v_codigo := '';
    for i in 0..7 loop
      v_codigo := v_codigo || substr(letras, 1 + get_byte(bytes, case when i < 6 then i else i + 3 end) % 31, 1);
    end loop;
    insert into public.grupos (nombre, codigo, administrador)
    values (trim(p_nombre), v_codigo, auth.uid())
    on conflict (codigo) do nothing
    returning id into v_id;
    exit when v_id is not null;
  end loop;
  insert into public.miembros (grupo_id, usuario_id) values (v_id, auth.uid());
  return v_id;
end;
$$;

create function public.unirse_a_grupo(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.grupos
  where codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  if v_id is null then
    raise exception 'No hay ningún grupo con ese código.';
  end if;
  insert into public.miembros (grupo_id, usuario_id) values (v_id, auth.uid())
  on conflict do nothing;
  return v_id;
end;
$$;

create function public.crear_partida(p_grupo uuid, p_titulo text, p_frases text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not privado.es_administrador(p_grupo) then
    raise exception 'Solo el administrador del grupo puede hacer eso.';
  end if;
  if char_length(trim(coalesce(p_titulo, ''))) not between 1 and 40 then
    raise exception 'El título debe tener entre 1 y 40 caracteres.';
  end if;
  insert into public.partidas (grupo_id, titulo) values (p_grupo, trim(p_titulo))
  on conflict (grupo_id) where estado <> 'terminada' do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'El grupo ya tiene una partida sin terminar.';
  end if;
  perform privado.guardar_frases(v_id, p_frases);
  return v_id;
end;
$$;

create function public.guardar_borrador(p_partida uuid, p_titulo text, p_frases text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'borrador', true);
  if char_length(trim(coalesce(p_titulo, ''))) not between 1 and 40 then
    raise exception 'El título debe tener entre 1 y 40 caracteres.';
  end if;
  perform privado.guardar_frases(p_partida, p_frases);
  update public.partidas set titulo = trim(p_titulo), actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

create function public.empezar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'borrador', true);
  if (select count(*) from public.casillas where partida_id = p_partida and texto <> '') <> 16 then
    raise exception 'Faltan frases: hay que rellenar las 16 casillas.';
  end if;
  update public.partidas
  set estado = 'activa', empezada_en = now(), actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

create function public.corregir_frase(p_partida uuid, p_posicion int, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'activa', true);
  if char_length(trim(coalesce(p_texto, ''))) not between 1 and 60 then
    raise exception 'La frase debe tener entre 1 y 60 caracteres.';
  end if;
  update public.casillas set texto = trim(p_texto)
  where partida_id = p_partida and posicion = p_posicion;
  if not found then raise exception 'Esa casilla no existe.'; end if;
  update public.partidas set actualizada_en = clock_timestamp() where id = p_partida;
end;
$$;

create function public.marcar_casilla(p_partida uuid, p_posicion int, p_marcada boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
  v_linea boolean;
  v_bingo boolean;
begin
  v := privado.bloquear_partida(p_partida, 'activa', false);
  if p_marcada then
    -- Si dos personas marcan a la vez, cuenta la primera.
    update public.casillas set marcada_por = auth.uid(), marcada_en = now()
    where partida_id = p_partida and posicion = p_posicion and marcada_en is null;
  else
    update public.casillas set marcada_por = null, marcada_en = null
    where partida_id = p_partida and posicion = p_posicion and marcada_en is not null;
  end if;
  if not found then return; end if;

  v_linea := privado.hay_linea(p_partida);
  select count(*) = 16 into v_bingo from public.casillas
  where partida_id = p_partida and marcada_en is not null;

  update public.partidas set
    linea_en = case when v_linea then coalesce(v.linea_en, now()) end,
    linea_por = case when not v_linea then null when v.linea_en is null then auth.uid() else v.linea_por end,
    estado = case when v_bingo then 'terminada' else 'activa' end,
    final = case when v_bingo then 'bingo' end,
    bingo_por = case when v_bingo then auth.uid() end,
    terminada_en = case when v_bingo then now() end,
    actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

create function public.cerrar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'activa', true);
  update public.partidas
  set estado = 'terminada', final = 'cerrada', terminada_en = now(), actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

-- Permisos -------------------------------------------------------------------

alter table public.perfiles enable row level security;
alter table public.grupos enable row level security;
alter table public.miembros enable row level security;
alter table public.partidas enable row level security;
alter table public.casillas enable row level security;

create policy "uno mismo y sus compañeros" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or privado.comparte_grupo(id));
create policy "miembros" on public.grupos for select to authenticated
  using (privado.es_miembro(id));
create policy "miembros" on public.miembros for select to authenticated
  using (privado.es_miembro(grupo_id));
create policy "miembros; borradores solo el administrador" on public.partidas for select to authenticated
  using (privado.es_miembro(grupo_id) and (estado <> 'borrador' or privado.es_administrador(grupo_id)));
create policy "quien ve la partida" on public.casillas for select to authenticated
  using (privado.ve_partida(partida_id));

revoke all on public.perfiles, public.grupos, public.miembros, public.partidas, public.casillas
  from anon, authenticated;
grant select on public.perfiles, public.grupos, public.miembros, public.partidas, public.casillas
  to authenticated;

revoke all on all functions in schema privado from public;
grant usage on schema privado to authenticated;
grant execute on function privado.es_miembro(uuid), privado.es_administrador(uuid),
  privado.comparte_grupo(uuid), privado.ve_partida(uuid) to authenticated;

revoke all on function
  public.crear_grupo(text), public.unirse_a_grupo(text),
  public.crear_partida(uuid, text, text[]), public.guardar_borrador(uuid, text, text[]),
  public.empezar_partida(uuid), public.corregir_frase(uuid, int, text),
  public.marcar_casilla(uuid, int, boolean), public.cerrar_partida(uuid)
from public, anon;
grant execute on function
  public.crear_grupo(text), public.unirse_a_grupo(text),
  public.crear_partida(uuid, text, text[]), public.guardar_borrador(uuid, text, text[]),
  public.empezar_partida(uuid), public.corregir_frase(uuid, int, text),
  public.marcar_casilla(uuid, int, boolean), public.cerrar_partida(uuid)
to authenticated;

-- Avisos en directo ------------------------------------------------------------

alter publication supabase_realtime add table public.partidas, public.miembros;
