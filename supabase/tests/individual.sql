-- Bingo individual. Usa los ayudantes de reglas.sql, que se ejecuta antes.
\set ON_ERROR_STOP on
\set a '''00000000-0000-4000-a000-000000000001'''
\set b '''00000000-0000-4000-a000-000000000002'''
\set c '''00000000-0000-4000-a000-000000000003'''
\set d '''00000000-0000-4000-a000-000000000004'''
\set x '''00000000-0000-4000-a000-000000000009'''
reset role;
insert into auth.users select u::uuid, '{}' from unnest(array[:a, :b, :c, :d, :x]) u;
-- Escribe y entrega un cartón con frases que dicen de quién son.
create function prueba.escribe(p_partida uuid, p_quien text, p_total int) returns void language plpgsql as $$
begin
  perform prueba.soy(p_quien);
  perform public.guardar_carton(p_partida, (select array_agg(right(p_quien, 1) || '-' || n) from generate_series(1, p_total) n));
  perform public.entregar_carton(p_partida, true);
end $$;
grant execute on all functions in schema prueba to authenticated;
set role authenticated;

select prueba.soy(:a);
select public.crear_grupo('Individual') as g \gset
select codigo as cod from public.grupos where id = :'g' \gset
select prueba.soy(:b);
select public.unirse_a_grupo(:'cod');
select prueba.falla(format($$ select public.pedir_cartones(%L, 'X', 12, 'P') $$, :'g'), 'Solo el administrador');
select prueba.soy(:a);
select prueba.falla(format($$ select public.pedir_cartones(%L, 'X', 13, 'P') $$, :'g'), '12, 16, 20 o 24');
select prueba.falla(format($$ select public.pedir_cartones(%L, 'X', 12, ' ') $$, :'g'), 'El premio');
select public.pedir_cartones(:'g', ' Cena ', 12, ' Elige la música ') as p \gset
select prueba.ok((select titulo = 'Cena' and premio = 'Elige la música' and estado = 'escribiendo' and modo = 'individual' from public.partidas where id = :'p'), 'partida pedida');
select prueba.falla(format($$ select public.pedir_cartones(%L, 'X', 12, 'P') $$, :'g'), 'sin terminar');

-- Quien entra a tiempo también escribe
select prueba.soy(:c);
select public.unirse_a_grupo(:'cod');
select prueba.ok((select count(*) = 3 from public.participantes where partida_id = :'p'), 'quien entra a tiempo juega');

-- Escribir: es secreto, y los demás solo ven cuántas lleva
select prueba.soy(:a);
select prueba.falla(format($$ select public.entregar_carton(%L, true) $$, :'p'), 'Faltan frases');
select public.guardar_carton(:'p', array['uno', ' ', 'tres'] || array_fill(''::text, '{9}'));
select prueba.falla(format($$ select public.entregar_carton(%L, true) $$, :'p'), 'Faltan frases');
select prueba.falla(format($$ select public.guardar_carton(%L, array_fill('a'::text, '{16}')) $$, :'p'), 'no tiene las casillas');
select prueba.falla(format($$ select public.guardar_carton(%L, array_fill(repeat('a', 61), '{12}')) $$, :'p'), '60 caracteres');
select prueba.soy(:b);
select prueba.ok((select escritas = 2 and not entregado from public.participantes where partida_id = :'p' and usuario_id = :a), 'se ve cuántas lleva');
select prueba.ok((select count(*) = 0 from public.escritos), 'pero no lo que escribe');
select prueba.falla(format($$ select public.repartir_cartones(%L) $$, :'p'), 'Solo el administrador');
select prueba.falla(format($$ select public.marcar_mi_casilla(%L, 0, true) $$, :'p'), 'todavía no ha empezado');
select prueba.soy(:x);
select prueba.falla(format($$ select public.guardar_carton(%L, array_fill('a'::text, '{12}')) $$, :'p'), 'No encontramos');
select prueba.ok((select count(*) = 0 from public.participantes), 'una extraña no ve nada');
select prueba.escribe(:'p', :a, 12);
select prueba.falla(format($$ select public.guardar_carton(%L, array_fill('a'::text, '{12}')) $$, :'p'), 'Ya has entregado');
select prueba.falla(format($$ select public.repartir_cartones(%L) $$, :'p'), 'al menos dos');
select public.entregar_carton(:'p', false);
select public.guardar_carton(:'p', array_fill('cambiada'::text, '{12}'));
select prueba.escribe(:'p', :a, 12);
select prueba.escribe(:'p', :b, 12);
select prueba.ok((select estado = 'escribiendo' from public.partidas where id = :'p'), 'falta uno: no se reparte');
select prueba.escribe(:'p', :c, 12);

-- Reparto
select prueba.ok((select estado = 'activa' from public.partidas where id = :'p'), 'con todos, se reparte solo');
select prueba.ok((select count(*) = 36 and count(distinct jugador) = 3 from public.casillas_individuales where partida_id = :'p'), 'un cartón para cada uno');
select prueba.ok(not exists (select 1 from public.casillas_individuales where left(texto, 1) = right(jugador::text, 1)), 'a nadie le toca el suyo');
select prueba.ok((select bool_and(split_part(texto, '-', 2)::int = posicion + 1) from public.casillas_individuales), 'en su orden');
select prueba.ok((select bool_and(autor is null) from public.participantes), 'no se dice de quién es cada uno');
select prueba.ok((select count(*) = 1 from public.escritos), 'ni lo cuenta la tabla de escritos');
select prueba.soy(:d);
select public.unirse_a_grupo(:'cod');
select prueba.ok((select count(*) = 3 from public.participantes where partida_id = :'p'), 'quien entra tarde no juega');
select prueba.ok((select count(*) = 36 from public.casillas_individuales), 'pero ve los cartones');
select public.marcar_mi_casilla(:'p', 0, true);
select prueba.ok((select count(marcada_en) = 0 from public.casillas_individuales), 'y no puede marcar');
select prueba.falla($$ update public.casillas_individuales set marcada_en = now() $$, 'permission denied');
select prueba.falla($$ select privado.repartir(gen_random_uuid()) $$, 'permission denied');

-- Marcar, línea y bingo
select prueba.soy(:a);
select public.marcar_mi_casilla(:'p', n, true) from unnest('{0,1,2,5}'::int[]) n;
select prueba.ok((select count(marcada_en) = 4 from public.casillas_individuales where jugador = :a)
  and (select count(marcada_en) = 0 from public.casillas_individuales where jugador <> :a), 'solo marca en el suyo');
select public.marcar_mi_casilla(:'p', 5, false);
select prueba.ok((select linea_en is null from public.partidas where id = :'p'), 'tres no son línea');
select public.marcar_mi_casilla(:'p', 3, true);
select prueba.ok((select linea_por = :a from public.partidas where id = :'p'), 'primera línea');
select prueba.falla(format($$ select public.marcar_mi_casilla(%L, 3, false) $$, :'p'), 'ya has cantado');
select prueba.ok((select marcada_en is not null from public.casillas_individuales where jugador = :a and posicion = 3), 'la línea cantada se queda');
select prueba.soy(:b);
select public.marcar_mi_casilla(:'p', n, true) from generate_series(0, 3) n;
select prueba.ok((select linea_por = :a from public.partidas where id = :'p'), 'la segunda línea no cuenta');
select public.marcar_mi_casilla(:'p', 3, false);
select prueba.ok((select linea_por = :a from public.partidas where id = :'p'), 'y desmarcarla no quita la primera');
select public.marcar_mi_casilla(:'p', n, true) from generate_series(3, 10) n;
select prueba.ok((select estado = 'activa' from public.partidas where id = :'p'), '11 de 12 no es bingo');
select public.marcar_mi_casilla(:'p', 11, true);
select prueba.ok((select estado = 'terminada' and final = 'bingo' and bingo_por = :b from public.partidas where id = :'p'), 'bingo');
select prueba.ok((select array_agg(usuario_id) = array[:b::uuid] from public.participantes where partida_id = :'p' and gano), 'gana quien lo canta');
select prueba.ok((select bool_and(p.autor <> p.usuario_id and right(p.autor::text, 1) = left(c.texto, 1))
  from public.participantes p join public.casillas_individuales c on c.partida_id = p.partida_id and c.jugador = p.usuario_id
  where p.partida_id = :'p'), 'al final se sabe quién escribió cada cartón');
select prueba.falla(format($$ select public.marcar_mi_casilla(%L, 0, false) $$, :'p'), 'ya ha terminado');
reset role;
select prueba.ok((select count(*) = 0 from public.escritos), 'los escritos se borran');

-- Finalizar sin bingo: quién gana según lo que ha marcado cada uno
create function prueba.finalizar(p_grupo uuid, p_a int[], p_b int[], p_c int[], p_linea text) returns text language plpgsql as $$
declare p uuid; r record;
begin
  perform prueba.soy('00000000-0000-4000-a000-000000000001');
  p := public.pedir_cartones(p_grupo, 'X', 12, 'P');
  for r in select * from (values ('1', p_a), ('2', p_b), ('3', p_c)) v (q, m) loop
    perform prueba.escribe(p, '00000000-0000-4000-a000-00000000000' || r.q, 12);
  end loop;
  perform prueba.soy('00000000-0000-4000-a000-000000000001');
  -- La cuarta persona no entrega.
  perform public.repartir_cartones(p);
  perform prueba.ok(not exists (select 1 from public.casillas_individuales where partida_id = p and left(texto, 1) = right(jugador::text, 1)), 'nadie con el suyo');
  for r in select * from (values ('1', p_a), ('2', p_b), ('3', p_c)) v (q, m) order by q = p_linea desc loop
    perform prueba.soy('00000000-0000-4000-a000-00000000000' || r.q);
    perform public.marcar_mi_casilla(p, n, true) from unnest(r.m) n;
  end loop;
  perform prueba.soy('00000000-0000-4000-a000-000000000001');
  perform public.cerrar_partida(p);
  return (select coalesce(string_agg(right(usuario_id::text, 1), '' order by usuario_id), '') from public.participantes where partida_id = p and gano);
end $$;
grant execute on function prueba.finalizar(uuid, int[], int[], int[], text) to authenticated;
set role authenticated;
select prueba.ok(prueba.finalizar(:'g', '{0}', '{0,5,9}', '{1,2}', '') = '2', 'gana quien más ha marcado');
select prueba.ok(prueba.finalizar(:'g', '{0,1,2,3}', '{0,1,2,5,6}', '{}', '') = '2', 'aunque otra persona tenga la línea');
select prueba.ok(prueba.finalizar(:'g', '{0,1,2,3}', '{0,1,2,5}', '{0,1,2,5}', '') = '1', 'en un empate decide la línea');
select prueba.ok(prueba.finalizar(:'g', '{0,1,2,3}', '{0,1,2,3}', '{}', '2') = '2', 'la primera línea');
select prueba.ok(prueba.finalizar(:'g', '{0,1}', '{4}', '{7,8}', '') = '13', 'sin línea, comparten');
select prueba.ok(prueba.finalizar(:'g', '{}', '{}', '{}', '') = '', 'sin marcas no gana nadie');

-- Cancelar mientras se escribe
select public.pedir_cartones(:'g', 'X', 16, 'P') as p \gset
select prueba.soy(:b);
select prueba.falla(format($$ select public.eliminar_partida(%L) $$, :'p'), 'Solo el administrador');
select prueba.soy(:a);
select public.eliminar_partida(:'p');
select prueba.ok((select count(*) = 0 from public.participantes where partida_id = :'p'), 'cancelar lo borra');

-- Salir: antes del reparto se retira su cartón, y si solo faltaba esa persona, se reparte
select public.pedir_cartones(:'g', 'X', 12, 'P') as p \gset
select prueba.escribe(:'p', :a, 12);
select prueba.escribe(:'p', :b, 12);
select prueba.escribe(:'p', :c, 12);
select prueba.soy(:d);
select public.salir_de_grupo(:'g');
select prueba.soy(:a);
select prueba.ok((select estado = 'activa' from public.partidas where id = :'p') and (select count(*) = 3 from public.participantes where partida_id = :'p'), 'si se va quien faltaba, se reparte');
select public.expulsar_miembro(:'g', :c);
select prueba.ok((select estado = 'activa' from public.partidas where id = :'p') and (select count(distinct jugador) = 2 from public.casillas_individuales where partida_id = :'p'), 'quien se va en juego deja la partida');
select public.cerrar_partida(:'p');
select prueba.ok((select count(autor) = 2 from public.participantes where partida_id = :'p'), 'aunque se vaya, se sabe qué cartón escribió');

-- El comunitario sigue igual
select public.crear_partida(:'g', 'C', array_fill('a'::text, '{16}')) as q \gset
select prueba.falla(format($$ select public.guardar_carton(%L, array_fill('a'::text, '{16}')) $$, :'q'), 'todavía no ha empezado');
select public.empezar_partida(:'q');
select public.cerrar_partida(:'q');

-- Borrar la cuenta y el grupo con una partida a medias
select public.pedir_cartones(:'g', 'X', 12, 'P') as p \gset
select prueba.escribe(:'p', :a, 12);
select prueba.escribe(:'p', :b, 12);
select public.eliminar_cuenta();
select prueba.soy(:a);
select prueba.ok((select estado = 'activa' from public.partidas where id = :'p') and (select count(*) = 1 from public.participantes where partida_id = :'p'), 'borrar la cuenta deja la partida');
select public.eliminar_grupo(:'g');
select public.crear_grupo('Sola') as g \gset
select public.pedir_cartones(:'g', 'X', 12, 'P') as p \gset
select prueba.escribe(:'p', :a, 12);
select prueba.ok((select estado = 'escribiendo' from public.partidas where id = :'p'), 'con una sola persona no se reparte');
select public.eliminar_grupo(:'g');
select public.crear_grupo('Sola') as g \gset
select public.pedir_cartones(:'g', 'X', 12, 'P');
select public.eliminar_cuenta();
reset role;
select prueba.ok((select count(*) = 0 from public.participantes) and (select count(*) = 0 from public.escritos)
  and (select count(*) = 0 from public.casillas_individuales), 'no queda nada');
set role anon;
select prueba.falla($$ select public.pedir_cartones(null, null, null, null) $$, 'permission denied');
select prueba.falla($$ select * from public.escritos $$, 'permission denied');
\echo INDIVIDUAL CORRECTO
