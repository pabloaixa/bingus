-- Bingo individual: cada persona escribe un cartón, se reparten al azar sin que a nadie le toque el
-- suyo y gana quien completa antes el que le ha tocado. El comunitario sigue igual.

alter table public.partidas add column modo text not null default 'comunitario'
  check (modo in ('comunitario', 'individual'));
-- Solo en el individual: las casillas de cada cartón y lo que gana quien haga la primera línea.
alter table public.partidas add column total smallint check (total in (12, 16, 20, 24));
alter table public.partidas add column premio text check (char_length(premio) between 1 and 40);
alter table public.partidas add constraint partidas_individual
  check ((modo = 'individual') = (total is not null and premio is not null));

-- «escribiendo»: cada uno prepara su cartón. Solo existe en el individual, que no tiene borrador.
alter table public.partidas drop constraint partidas_estado_check;
alter table public.partidas add constraint partidas_estado_check
  check (estado in ('borrador', 'escribiendo', 'activa', 'terminada'));

-- Quién juega. Lo ve todo el grupo, así que aquí no puede estar nada secreto.
create table public.participantes (
  partida_id uuid not null references public.partidas (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  escritas smallint not null default 0,
  entregado boolean not null default false,
  gano boolean not null default false,
  -- Quién escribió el cartón con el que juega. Está vacío hasta que termina la partida.
  autor uuid references public.perfiles (id) on delete set null,
  primary key (partida_id, usuario_id)
);

-- Lo que escribe cada uno. Solo lo ve su autor, y se borra al terminar.
create table public.escritos (
  partida_id uuid not null,
  autor uuid not null,
  frases text[] not null,
  -- A quién le ha tocado.
  para uuid,
  primary key (partida_id, autor),
  foreign key (partida_id) references public.partidas (id) on delete cascade,
  foreign key (autor) references public.perfiles (id) on delete cascade
);

-- Los cartones ya repartidos.
create table public.casillas_individuales (
  partida_id uuid not null,
  jugador uuid not null,
  posicion smallint not null check (posicion between 0 and 23),
  texto text not null check (char_length(texto) between 1 and 60),
  marcada_en timestamptz,
  primary key (partida_id, jugador, posicion),
  foreign key (partida_id, jugador) references public.participantes (partida_id, usuario_id) on delete cascade
);

-- Ayudantes ------------------------------------------------------------------------

create or replace function privado.bloquear_partida(p_partida uuid, p_estado text, p_solo_admin boolean)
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
      when 'escribiendo' then 'La partida todavía no ha empezado.'
      when 'activa' then 'La partida ya ha empezado.'
      else 'La partida ya ha terminado.' end;
  end if;
  return v;
end;
$$;

-- Una línea son 4 casillas seguidas en horizontal, vertical o diagonal.
create function privado.forman_linea(p_posiciones int[]) returns boolean
language sql immutable set search_path = '' as $$
  with m as (select p / 4 as fila, p % 4 as columna from unnest(p_posiciones) p)
  select exists (
    select 1 from m
    cross join (values (0, 1), (1, 0), (1, 1), (1, -1)) as d (fila, columna)
    where (
      select count(*) from generate_series(1, 3) as paso
      join m as otra on otra.fila = m.fila + paso * d.fila and otra.columna = m.columna + paso * d.columna
    ) = 3
  );
$$;

create or replace function privado.hay_linea(p_partida uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.forman_linea(array(
    select posicion::int from public.casillas where partida_id = p_partida and marcada_en is not null
  ));
$$;

create function privado.hay_linea_de(p_partida uuid, p_jugador uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.forman_linea(array(
    select posicion::int from public.casillas_individuales
    where partida_id = p_partida and jugador = p_jugador and marcada_en is not null
  ));
$$;

-- Reparte los cartones entregados. Quien no haya entregado el suyo se queda sin jugar.
create function privado.repartir(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_autores uuid[];
  v_jugadores uuid[];
begin
  delete from public.escritos e using public.participantes p
  where e.partida_id = p_partida and p.partida_id = p_partida and p.usuario_id = e.autor and not p.entregado;
  delete from public.participantes where partida_id = p_partida and not entregado;

  select array_agg(autor) into v_autores from public.escritos where partida_id = p_partida;
  -- Se baraja hasta que a nadie le toca el suyo: de media, unas 3 veces.
  loop
    select array_agg(a order by random()) into v_jugadores from unnest(v_autores) a;
    exit when not exists (
      select 1 from unnest(v_autores, v_jugadores) as x (autor, jugador) where x.autor = x.jugador
    );
  end loop;
  update public.escritos e set para = x.jugador
  from unnest(v_autores, v_jugadores) as x (autor, jugador)
  where e.partida_id = p_partida and e.autor = x.autor;

  insert into public.casillas_individuales (partida_id, jugador, posicion, texto)
  select p_partida, e.para, f.n - 1, f.texto
  from public.escritos e, unnest(e.frases) with ordinality as f (texto, n)
  where e.partida_id = p_partida;
  update public.partidas
  set estado = 'activa', empezada_en = now(), actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

-- Reparte si ya han entregado todos y hay al menos dos cartones. Si no, solo avisa del cambio.
create function privado.repartir_si_estan_todos(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) >= 2 and bool_and(entregado) from public.participantes where partida_id = p_partida) then
    perform privado.repartir(p_partida);
  else
    update public.partidas set actualizada_en = clock_timestamp() where id = p_partida;
  end if;
end;
$$;

-- Al acabar se sabe quién escribió cada cartón.
create function privado.descubrir_autores(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.participantes p set autor = e.autor
  from public.escritos e
  where p.partida_id = p_partida and e.partida_id = p_partida and e.para = p.usuario_id;
  delete from public.escritos where partida_id = p_partida;
end;
$$;

-- Quien entra mientras se escriben los cartones también juega. Quien sale deja la partida.
create function privado.al_cambiar_miembros() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
begin
  select * into v from public.partidas
  where grupo_id = case when tg_op = 'INSERT' then new.grupo_id else old.grupo_id end
    and modo = 'individual' and estado in ('escribiendo', 'activa')
    -- Si se está eliminando el grupo entero, no hay nada que hacer.
    and exists (select 1 from public.grupos g where g.id = grupo_id)
  for update;
  if v.id is null then return null; end if;

  if tg_op = 'INSERT' then
    if v.estado = 'escribiendo' then
      insert into public.participantes (partida_id, usuario_id) values (v.id, new.usuario_id);
      update public.partidas set actualizada_en = clock_timestamp() where id = v.id;
    end if;
    return null;
  end if;

  delete from public.participantes where partida_id = v.id and usuario_id = old.usuario_id;
  if v.estado = 'escribiendo' then
    delete from public.escritos where partida_id = v.id and autor = old.usuario_id;
    perform privado.repartir_si_estan_todos(v.id);
  else
    update public.partidas set actualizada_en = clock_timestamp() where id = v.id;
  end if;
  return null;
end;
$$;

create trigger al_cambiar_miembros after insert or delete on public.miembros
for each row execute function privado.al_cambiar_miembros();

-- Funciones que usa la app -----------------------------------------------------------

create function public.pedir_cartones(p_grupo uuid, p_titulo text, p_total int, p_premio text) returns uuid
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
  if char_length(trim(coalesce(p_premio, ''))) not between 1 and 40 then
    raise exception 'El premio debe tener entre 1 y 40 caracteres.';
  end if;
  if p_total is null or p_total not in (12, 16, 20, 24) then
    raise exception 'Cada cartón debe tener 12, 16, 20 o 24 casillas.';
  end if;
  -- Se bloquea el grupo para que quien esté entrando no se quede fuera.
  perform 1 from public.grupos where id = p_grupo for update;
  insert into public.partidas (grupo_id, titulo, modo, estado, total, premio)
  values (p_grupo, trim(p_titulo), 'individual', 'escribiendo', p_total, trim(p_premio))
  on conflict (grupo_id) where estado <> 'terminada' do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'El grupo ya tiene una partida sin terminar.';
  end if;
  insert into public.participantes (partida_id, usuario_id)
  select v_id, usuario_id from public.miembros where grupo_id = p_grupo;
  -- Vuelve a avisar: el primer aviso puede llegar antes de que estén los participantes.
  update public.partidas set actualizada_en = clock_timestamp() where id = v_id;
  return v_id;
end;
$$;

create function public.guardar_carton(p_partida uuid, p_frases text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
  v_frases text[];
  v_escritas int;
begin
  v := privado.bloquear_partida(p_partida, 'escribiendo', false);
  if coalesce(array_length(p_frases, 1), 0) <> v.total then
    raise exception 'Ese cartón no tiene las casillas de este bingo.';
  end if;
  select array_agg(trim(coalesce(f.texto, '')) order by f.n), count(*) filter (where trim(coalesce(f.texto, '')) <> '')
  into v_frases, v_escritas
  from unnest(p_frases) with ordinality as f (texto, n);
  if exists (select 1 from unnest(v_frases) f where char_length(f) > 60) then
    raise exception 'Cada frase puede tener 60 caracteres como máximo.';
  end if;
  if (select entregado from public.participantes where partida_id = p_partida and usuario_id = auth.uid()) then
    raise exception 'Ya has entregado tu cartón.';
  end if;
  insert into public.escritos (partida_id, autor, frases) values (p_partida, auth.uid(), v_frases)
  on conflict (partida_id, autor) do update set frases = excluded.frases;
  -- Los demás solo ven cuántas lleva, y solo se les avisa si cambia.
  update public.participantes set escritas = v_escritas
  where partida_id = p_partida and usuario_id = auth.uid() and escritas <> v_escritas;
  if found then
    update public.partidas set actualizada_en = clock_timestamp() where id = p_partida;
  end if;
end;
$$;

-- Con p_entregado en falso, lo recupera para cambiarlo.
create function public.entregar_carton(p_partida uuid, p_entregado boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'escribiendo', false);
  if p_entregado and not exists (
    select 1 from public.escritos
    where partida_id = p_partida and autor = auth.uid() and '' <> all (frases)
  ) then
    raise exception 'Faltan frases: hay que rellenar todas las casillas.';
  end if;
  update public.participantes set entregado = p_entregado
  where partida_id = p_partida and usuario_id = auth.uid();
  perform privado.repartir_si_estan_todos(p_partida);
end;
$$;

-- Sin esperar a quien no haya entregado el suyo.
create function public.repartir_cartones(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'escribiendo', true);
  if (select count(*) from public.participantes where partida_id = p_partida and entregado) < 2 then
    raise exception 'Hacen falta al menos dos cartones para repartir.';
  end if;
  perform privado.repartir(p_partida);
end;
$$;

-- Cada uno marca solo en su cartón. Como la partida se bloquea, gana quien llega antes.
create function public.marcar_mi_casilla(p_partida uuid, p_posicion int, p_marcada boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
  v_yo constant uuid := auth.uid();
  v_linea boolean;
  v_bingo boolean;
begin
  v := privado.bloquear_partida(p_partida, 'activa', false);
  update public.casillas_individuales set marcada_en = case when p_marcada then now() end
  where partida_id = p_partida and jugador = v_yo and posicion = p_posicion
    and (marcada_en is null) = p_marcada;
  if not found then return; end if;

  v_linea := privado.hay_linea_de(p_partida, v_yo);
  if not p_marcada and v.linea_por = v_yo and not v_linea then
    raise exception 'Esa casilla es de la línea que ya has cantado.';
  end if;
  v_bingo := not exists (
    select 1 from public.casillas_individuales
    where partida_id = p_partida and jugador = v_yo and marcada_en is null
  );
  update public.partidas set
    linea_en = case when v_linea then coalesce(v.linea_en, now()) else v.linea_en end,
    linea_por = case when v_linea and v.linea_en is null then v_yo else v.linea_por end,
    estado = case when v_bingo then 'terminada' else 'activa' end,
    final = case when v_bingo then 'bingo' end,
    bingo_por = case when v_bingo then v_yo end,
    terminada_en = case when v_bingo then now() end,
    actualizada_en = clock_timestamp()
  where id = p_partida;
  if v_bingo then
    update public.participantes set gano = true where partida_id = p_partida and usuario_id = v_yo;
    perform privado.descubrir_autores(p_partida);
  end if;
end;
$$;

-- En el individual, si se acaba sin bingo gana quien más ha marcado. Si empatan, quien hizo la
-- primera línea; y si no fue ninguno de ellos, comparten la victoria.
create or replace function public.cerrar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
begin
  v := privado.bloquear_partida(p_partida, 'activa', true);
  update public.partidas
  set estado = 'terminada', final = 'cerrada', terminada_en = now(), actualizada_en = clock_timestamp()
  where id = p_partida;
  if v.modo = 'individual' then
    with cuentas as (
      select jugador, count(marcada_en) as n from public.casillas_individuales
      where partida_id = p_partida group by jugador
    ), primeros as (
      select jugador from cuentas where n > 0 and n = (select max(n) from cuentas)
    )
    update public.participantes set gano = true
    where partida_id = p_partida and usuario_id in (select jugador from primeros)
      and (usuario_id = v.linea_por or not exists (select 1 from primeros where jugador = v.linea_por));
    perform privado.descubrir_autores(p_partida);
  end if;
end;
$$;

-- También cancela un bingo individual mientras se escriben los cartones.
create or replace function public.eliminar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
begin
  v := privado.bloquear_partida(
    p_partida,
    case when exists (select 1 from public.partidas where id = p_partida and estado = 'escribiendo')
      then 'escribiendo' else 'terminada' end,
    true
  );
  delete from public.partidas where id = p_partida;
  -- Los borrados no se avisan: se avisa de que el grupo ha cambiado.
  update public.grupos set actualizado_en = clock_timestamp() where id = v.grupo_id;
end;
$$;

-- Permisos ---------------------------------------------------------------------------

alter table public.participantes enable row level security;
alter table public.escritos enable row level security;
alter table public.casillas_individuales enable row level security;

create policy "quien ve la partida" on public.participantes for select to authenticated
  using (privado.ve_partida(partida_id));
create policy "quien ve la partida" on public.casillas_individuales for select to authenticated
  using (privado.ve_partida(partida_id));
create policy "solo su autor" on public.escritos for select to authenticated
  using (autor = (select auth.uid()));

revoke all on public.participantes, public.escritos, public.casillas_individuales from anon, authenticated;
grant select on public.participantes, public.escritos, public.casillas_individuales to authenticated;

revoke all on function
  privado.forman_linea(int[]), privado.hay_linea_de(uuid, uuid), privado.repartir(uuid),
  privado.repartir_si_estan_todos(uuid), privado.descubrir_autores(uuid), privado.al_cambiar_miembros()
from public;

revoke all on function
  public.pedir_cartones(uuid, text, int, text), public.guardar_carton(uuid, text[]),
  public.entregar_carton(uuid, boolean), public.repartir_cartones(uuid),
  public.marcar_mi_casilla(uuid, int, boolean)
from public, anon;
grant execute on function
  public.pedir_cartones(uuid, text, int, text), public.guardar_carton(uuid, text[]),
  public.entregar_carton(uuid, boolean), public.repartir_cartones(uuid),
  public.marcar_mi_casilla(uuid, int, boolean)
to authenticated;
