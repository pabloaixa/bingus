-- Cartones de más de 16 frases: siempre de 4 columnas, con filas completas, de 16 a 60 casillas.
-- Una línea son 4 casillas seguidas en horizontal, vertical o diagonal. En un cartón de 16
-- son las mismas 10 líneas de siempre, así que las partidas ya empezadas no cambian.

alter table public.casillas drop constraint casillas_posicion_check;
alter table public.casillas add constraint casillas_posicion_check check (posicion between 0 and 59);

create or replace function privado.hay_linea(p_partida uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with m as (
    select posicion / 4 as fila, posicion % 4 as columna
    from public.casillas where partida_id = p_partida and marcada_en is not null
  )
  select exists (
    select 1 from m
    cross join (values (0, 1), (1, 0), (1, 1), (1, -1)) as d (fila, columna)
    where (
      select count(*) from generate_series(1, 3) as paso
      join m as otra on otra.fila = m.fila + paso * d.fila and otra.columna = m.columna + paso * d.columna
    ) = 3
  );
$$;

create or replace function privado.guardar_frases(p_partida uuid, p_frases text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_total int := coalesce(array_length(p_frases, 1), 0);
begin
  if v_total not between 16 and 60 or v_total % 4 <> 0 then
    raise exception 'El cartón debe tener entre 16 y 60 casillas, en filas de 4.';
  end if;
  if exists (select 1 from unnest(p_frases) f where char_length(trim(f)) > 60) then
    raise exception 'Cada frase puede tener 60 caracteres como máximo.';
  end if;
  delete from public.casillas where partida_id = p_partida and posicion >= v_total;
  insert into public.casillas (partida_id, posicion, texto)
  select p_partida, f.n - 1, coalesce(trim(f.texto), '')
  from unnest(p_frases) with ordinality as f (texto, n)
  on conflict (partida_id, posicion) do update set texto = excluded.texto;
end;
$$;

create or replace function public.empezar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.bloquear_partida(p_partida, 'borrador', true);
  if exists (select 1 from public.casillas where partida_id = p_partida and texto = '') then
    raise exception 'Faltan frases: hay que rellenar todas las casillas.';
  end if;
  update public.partidas
  set estado = 'activa', empezada_en = now(), actualizada_en = clock_timestamp()
  where id = p_partida;
end;
$$;

create or replace function public.marcar_casilla(p_partida uuid, p_posicion int, p_marcada boolean) returns void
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
  v_bingo := not exists (
    select 1 from public.casillas where partida_id = p_partida and marcada_en is null
  );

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
