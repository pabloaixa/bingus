-- Juega partidas completas y comprueba reglas y permisos. Falla al primer error.
\set ON_ERROR_STOP on
create schema prueba;
grant usage on schema prueba to authenticated, anon;

create function prueba.soy(p text) returns void language sql as
  $$ select set_config('prueba.usuario', p, false) $$;
create function prueba.falla(p_sql text, p_esperado text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm not like '%' || p_esperado || '%' then
      raise exception 'Error inesperado en [%]: %', p_sql, sqlerrm;
    end if;
    return;
  end;
  raise exception 'Debía fallar: %', p_sql;
end $$;
create function prueba.ok(p boolean, p_que text) returns void language plpgsql as
  $$ begin if p is not true then raise exception 'No se cumple: %', p_que; end if; end $$;

\set ana '''00000000-0000-4000-8000-000000000001'''
\set luis '''00000000-0000-4000-8000-000000000002'''
\set eva '''00000000-0000-4000-8000-000000000003'''
insert into auth.users values (:ana, '{"nombre":"Ana"}'), (:luis, '{"nombre":"  Luis "}'), (:eva, '{}');
select prueba.ok((select array_agg(nombre order by id) = '{Ana,Luis,Jugador}' from public.perfiles), 'perfiles creados');

set role authenticated;

-- Grupo e invitación
select prueba.soy(:ana);
select public.crear_grupo(' Cena ') as g \gset
select codigo as c from public.grupos \gset
select prueba.ok(:'c' ~ '^[A-HJKMNP-Z2-9]{8}$', 'formato del código');
select prueba.soy(:luis);
select prueba.ok((select count(*) = 0 from public.grupos), 'un extraño no ve el grupo');
select prueba.ok((select count(*) = 1 from public.perfiles), 'un extraño solo ve su perfil');
select prueba.falla($$ select public.unirse_a_grupo('NADA') $$, 'ningún grupo');
select public.unirse_a_grupo(lower(left(:'c', 4)) || '-' || right(:'c', 4));
select public.unirse_a_grupo(:'c');
select prueba.ok((select count(*) = 2 from public.miembros), 'unirse dos veces no duplica');

-- Borrador
select prueba.falla(format($$ select public.crear_partida(%L, 'X', array_fill('a'::text, '{16}')) $$, :'g'), 'Solo el administrador');
select prueba.soy(:ana);
select public.crear_partida(:'g', 'Navidad', array_fill(''::text, '{16}')) as p \gset
select prueba.falla(format($$ select public.crear_partida(%L, 'X', array_fill('a'::text, '{16}')) $$, :'g'), 'sin terminar');
select prueba.falla(format($$ select public.empezar_partida(%L) $$, :'p'), 'Faltan frases');
select prueba.falla(format($$ select public.guardar_borrador(%L, 'X', '{a,b}') $$, :'p'), 'entre 16 y 60');
select prueba.falla(format($$ select public.guardar_borrador(%L, 'X', array_fill('a'::text, '{18}')) $$, :'p'), 'filas de 4');
select prueba.falla(format($$ select public.guardar_borrador(%L, 'X', array_fill('a'::text, '{64}')) $$, :'p'), 'entre 16 y 60');
select public.guardar_borrador(:'p', 'Navidad', array_fill('a'::text, '{24}'));
select prueba.ok((select count(*) = 24 from public.casillas), 'el cartón crece');
select prueba.falla(format($$ select public.guardar_borrador(%L, 'X', array_fill(repeat('a', 61), '{16}')) $$, :'p'), '60 caracteres');
select public.guardar_borrador(:'p', 'Navidad', (select array_agg('Frase ' || n) from generate_series(1, 16) n));
select prueba.ok((select count(*) = 16 from public.casillas), 'y vuelve a encoger');
select prueba.falla(format($$ select public.marcar_casilla(%L, 0, true) $$, :'p'), 'todavía no ha empezado');
select prueba.soy(:luis);
select prueba.ok((select count(*) = 0 from public.partidas), 'un jugador no ve el borrador');
select prueba.ok((select count(*) = 0 from public.casillas), 'ni sus frases');
select prueba.falla(format($$ select public.empezar_partida(%L) $$, :'p'), 'Solo el administrador');
select prueba.soy(:ana);
select public.empezar_partida(:'p');

-- Juego: marca cualquiera y la marca es de todos
select prueba.soy(:luis);
select prueba.ok((select count(*) = 16 from public.casillas), 'el jugador ve el cartón');
select prueba.falla(format($$ select public.corregir_frase(%L, 0, 'x') $$, :'p'), 'Solo el administrador');
select prueba.falla(format($$ select public.cerrar_partida(%L) $$, :'p'), 'Solo el administrador');
select public.marcar_casilla(:'p', 0, true);
select prueba.soy(:ana);
select public.marcar_casilla(:'p', 0, true);
select prueba.ok((select marcada_por = :luis from public.casillas where posicion = 0), 'cuenta quien marcó primero');
select public.corregir_frase(:'p', 0, ' Corregida ');
select prueba.ok((select texto = 'Corregida' and marcada_en is not null from public.casillas where posicion = 0), 'corregir conserva la marca');
select public.marcar_casilla(:'p', n, true) from unnest('{5,10}'::int[]) n;
select prueba.ok((select linea_en is null from public.partidas), 'tres no son línea');
select public.marcar_casilla(:'p', 15, true);
select prueba.ok((select linea_en is not null and linea_por = :ana and estado = 'activa' from public.partidas), 'diagonal');
select public.marcar_casilla(:'p', 15, false);
select prueba.ok((select linea_en is null and linea_por is null from public.partidas), 'desmarcar deshace la línea');
select public.marcar_casilla(:'p', n, true) from unnest('{3,6,9}'::int[]) n;
select prueba.ok((select linea_en is null from public.partidas), 'antidiagonal incompleta');
select public.marcar_casilla(:'p', 12, true);
select prueba.ok((select linea_en is not null from public.partidas), 'antidiagonal');
select prueba.soy(:luis);
select public.marcar_casilla(:'p', n, true) from generate_series(0, 15) n where n <> 15;
select prueba.ok((select estado = 'activa' from public.partidas), '15 no es bingo');
select public.marcar_casilla(:'p', 15, true);
select prueba.ok((select estado = 'terminada' and final = 'bingo' and bingo_por = :luis and terminada_en is not null from public.partidas), 'bingo');
select prueba.falla(format($$ select public.marcar_casilla(%L, 0, false) $$, :'p'), 'ya ha terminado');

-- Segunda partida: filas, columnas y cierre
select prueba.soy(:ana);
select public.crear_partida(:'g', 'Otra', array_fill('a'::text, '{16}')) as q \gset
select public.empezar_partida(:'q');
create temp table lineas as
  select array_agg(n) l from generate_series(0, 15) n group by n / 4
  union all select array_agg(n) from generate_series(0, 15) n group by n % 4;
do $$
declare r record; q uuid := (select id from public.partidas where estado = 'activa');
begin
  for r in select l from lineas loop
    perform public.marcar_casilla(q, x, true) from unnest(r.l) x;
    perform prueba.ok((select linea_en is not null from public.partidas where id = q), 'línea ' || r.l::text);
    perform public.marcar_casilla(q, x, false) from unnest(r.l) x;
    perform prueba.ok((select linea_en is null from public.partidas where id = q), 'sin línea ' || r.l::text);
  end loop;
end $$;
select public.cerrar_partida(:'q');
select prueba.ok((select count(*) = 2 from public.partidas where estado = 'terminada'), 'historial');

-- Tercera partida: un cartón largo. Una línea son 4 seguidas, estén donde estén.
select public.crear_partida(:'g', 'Larga', array_fill('a'::text, '{24}')) as r \gset
select public.empezar_partida(:'r');
create temp table casos (l int[], hay boolean);
insert into casos values
  ('{20,21,22,23}', true), ('{8,12,16,20}', true), ('{8,13,18,23}', true), ('{11,14,17,20}', true),
  ('{0,4,8,16}', false), ('{0,4,16,20}', false), ('{2,3,4,5}', false), ('{0,5,10,19}', false);
do $$
declare r record; q uuid := (select id from public.partidas where estado = 'activa');
begin
  for r in select * from casos loop
    perform public.marcar_casilla(q, x, true) from unnest(r.l) x;
    perform prueba.ok((select (linea_en is not null) = r.hay from public.partidas where id = q), 'cartón largo ' || r.l::text);
    perform public.marcar_casilla(q, x, false) from unnest(r.l) x;
  end loop;
end $$;
select public.marcar_casilla(:'r', n, true) from generate_series(0, 22) n;
select prueba.ok((select estado = 'activa' from public.partidas where id = :'r'), '23 de 24 no es bingo');
select public.marcar_casilla(:'r', 23, true);
select prueba.ok((select final = 'bingo' from public.partidas where id = :'r'), '24 de 24 es bingo');

-- Extraños y escrituras directas
select prueba.soy(:eva);
select prueba.ok((select count(*) = 0 from public.partidas), 'extraña sin partidas');
select prueba.falla(format($$ select public.marcar_casilla(%L, 0, true) $$, :'q'), 'No encontramos');
select prueba.soy(:ana);
select prueba.falla($$ update public.casillas set texto = 'x' $$, 'permission denied');
select prueba.falla($$ insert into public.miembros select id, administrador from public.grupos $$, 'permission denied');
select prueba.falla($$ select privado.guardar_frases(gen_random_uuid(), '{}') $$, 'permission denied');
-- Colores: cada uno el suyo, y al salir queda libre
select prueba.soy(:ana);
select prueba.ok((select bool_and(color is null) from public.miembros), 'el color no viene puesto');
select public.elegir_color(:'g', 3);
select prueba.soy(:luis);
select prueba.falla(format($$ select public.elegir_color(%L, 3) $$, :'g'), 'ya lo tiene otra persona');
select prueba.falla(format($$ select public.elegir_color(%L, 12) $$, :'g'), 'no existe');
select public.elegir_color(:'g', 4);
select public.elegir_color(:'g', 5);
select prueba.ok((select array_agg(color order by color) = '{3,5}' from public.miembros), 'colores elegidos');
select prueba.soy(:eva);
select prueba.falla(format($$ select public.elegir_color(%L, 1) $$, :'g'), 'No formas parte');

-- Perfil y fotos
select public.cambiar_nombre(' Eva ');
select prueba.ok((select nombre = 'Eva' from public.perfiles), 'cambia su nombre');
select prueba.falla($$ select public.cambiar_nombre('  ') $$, 'entre 1 y 30');
select prueba.falla(format($$ select public.cambiar_foto_perfil('perfiles/%s/a.jpg') $$, :ana), 'no es válida');
select prueba.falla($$ select public.cambiar_foto_perfil('https://otro.sitio/a.jpg') $$, 'no es válida');
select public.cambiar_foto_perfil('perfiles/' || :eva || '/a-1.jpg');
select prueba.ok((select foto like 'perfiles/%/a-1.jpg' from public.perfiles), 'pone su foto');
select public.cambiar_foto_perfil(null);
select prueba.ok((select foto is null from public.perfiles), 'quita su foto');
insert into storage.objects (bucket_id, name) values ('fotos', 'perfiles/' || :eva || '/a.jpg');
select prueba.falla(format($$ insert into storage.objects (bucket_id, name) values ('fotos', 'perfiles/%s/a.jpg') $$, :ana), 'row-level security');
select prueba.falla(format($$ insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/%s/a.jpg') $$, :'g'), 'row-level security');
select prueba.falla($$ insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/x/a.jpg') $$, 'row-level security');
select prueba.falla(format($$ select public.cambiar_foto_grupo(%L, null) $$, :'g'), 'Solo el administrador');
select prueba.soy(:luis);
select prueba.falla(format($$ insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/%s/a.jpg') $$, :'g'), 'row-level security');
select prueba.ok((select count(*) = 0 from storage.objects), 'nadie lista las fotos de otros');
select prueba.soy(:ana);
insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/' || :'g' || '/a.jpg');
select public.cambiar_foto_grupo(:'g', 'grupos/' || :'g' || '/a.jpg');
select prueba.ok((select foto is not null from public.grupos), 'pone la foto del grupo');

-- Más administradores: los nombra quien creó el grupo, y pueden con los bingos y la foto
select prueba.soy(:luis);
select prueba.falla(format($$ select public.cambiar_administrador(%L, %L, true) $$, :'g', :luis), 'Solo quien creó');
select prueba.falla($$ update public.miembros set es_admin = true $$, 'permission denied');
select prueba.soy(:ana);
select prueba.falla(format($$ select public.cambiar_administrador(%L, %L, true) $$, :'g', :eva), 'ya no está');
select public.crear_partida(:'g', 'De dos', array_fill('a'::text, '{16}')) as d \gset
select public.cambiar_administrador(:'g', :luis, true);
select prueba.soy(:luis);
select prueba.ok((select count(*) = 1 from public.partidas where id = :'d'), 'el nuevo administrador ve el borrador');
select prueba.ok((select count(*) = 16 from public.casillas where partida_id = :'d'), 'y sus frases');
select public.guardar_borrador(:'d', 'Entre dos', array_fill('b'::text, '{16}'));
select public.empezar_partida(:'d');
select public.corregir_frase(:'d', 0, 'c');
select public.cerrar_partida(:'d');
select public.crear_partida(:'g', 'De Luis', array_fill('a'::text, '{16}')) as l \gset
select public.cambiar_foto_grupo(:'g', 'grupos/' || :'g' || '/b.jpg');
insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/' || :'g' || '/b.jpg');
select prueba.falla(format($$ select public.cambiar_administrador(%L, %L, true) $$, :'g', :luis), 'Solo quien creó');
select prueba.falla(format($$ select public.eliminar_grupo(%L) $$, :'g'), 'Solo quien creó');
select prueba.soy(:eva);
select prueba.falla(format($$ select public.cambiar_administrador(%L, %L, false) $$, :'g', :luis), 'Solo quien creó');
select prueba.soy(:ana);
select public.cambiar_administrador(:'g', :luis, false);
select prueba.soy(:luis);
select prueba.ok((select count(*) = 0 from public.partidas where id = :'l'), 'al dejar de serlo no ve el borrador');
select prueba.falla(format($$ select public.empezar_partida(%L) $$, :'l'), 'Solo el administrador');
select prueba.falla(format($$ select public.cambiar_foto_grupo(%L, null) $$, :'g'), 'Solo el administrador');
select prueba.soy(:ana);
select public.cambiar_administrador(:'g', :luis, true);

-- Máximo de fotos por persona, sumando todas sus carpetas
insert into storage.objects (bucket_id, name)
  select 'fotos', 'perfiles/' || :ana || '/m' || n || '.jpg' from generate_series(1, 38) n;
insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/' || :'g' || '/m.jpg');
select prueba.falla(format($$ insert into storage.objects (bucket_id, name) values ('fotos', 'perfiles/%s/n.jpg') $$, :ana), 'row-level security');
select prueba.falla(format($$ insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/%s/n.jpg') $$, :'g'), 'row-level security');
delete from storage.objects where name = 'grupos/' || :'g' || '/m.jpg';
insert into storage.objects (bucket_id, name) values ('fotos', 'grupos/' || :'g' || '/n.jpg');

-- Cambiar el código y expulsar: solo quien creó el grupo, y el código anterior deja de valer
select prueba.soy(:luis);
select prueba.falla(format($$ select public.cambiar_codigo(%L) $$, :'g'), 'Solo quien creó');
select prueba.falla(format($$ select public.expulsar_miembro(%L, %L) $$, :'g', :ana), 'Solo quien creó');
select prueba.falla(format($$ select privado.renovar_codigo(%L) $$, :'g'), 'permission denied');
select prueba.soy(:ana);
select public.cambiar_codigo(:'g');
select codigo as c2 from public.grupos where id = :'g' \gset
select prueba.ok(:'c2' ~ '^[A-HJKMNP-Z2-9]{8}$' and :'c2' <> :'c', 'código nuevo');
select prueba.falla(format($$ select public.expulsar_miembro(%L, %L) $$, :'g', :ana), 'tienes que eliminarlo');
select prueba.falla(format($$ select public.expulsar_miembro(%L, %L) $$, :'g', :eva), 'ya no está');
select prueba.ok((select codigo = :'c2' from public.grupos where id = :'g'), 'si no expulsa, el código no cambia');
select prueba.soy(:eva);
select prueba.falla(format($$ select public.unirse_a_grupo(%L) $$, :'c'), 'ningún grupo');
select prueba.soy(:ana);
select public.expulsar_miembro(:'g', :luis);
select codigo as c from public.grupos where id = :'g' \gset
select prueba.soy(:luis);
select prueba.ok((select count(*) = 0 from public.grupos) and (select count(*) = 0 from public.partidas), 'el expulsado no ve nada');
select prueba.falla(format($$ select public.unirse_a_grupo(%L) $$, :'c2'), 'ningún grupo');
select public.unirse_a_grupo(:'c');
select prueba.ok((select not es_admin from public.miembros where usuario_id = :luis), 'si vuelve, ya no es administrador');
select prueba.soy(:ana);

-- Salir y eliminar
select prueba.falla(format($$ select public.salir_de_grupo(%L) $$, :'g'), 'tienes que eliminarlo');
select prueba.soy(:luis);
select prueba.falla(format($$ select public.eliminar_grupo(%L) $$, :'g'), 'Solo quien creó');
select actualizado_en as antes from public.grupos where id = :'g' \gset
select public.salir_de_grupo(:'g');
select prueba.ok((select count(*) = 0 from public.grupos), 'quien sale deja de ver el grupo');
select prueba.soy(:ana);
select prueba.ok((select actualizado_en > :'antes' from public.grupos where id = :'g'), 'al salir alguien, el grupo avisa');
select prueba.soy(:eva);
select public.unirse_a_grupo(:'c');
select public.elegir_color(:'g', 5);
select prueba.ok((select bool_and(marcada_en is not null) from public.casillas where partida_id = :'p'), 'las marcas de quien salió siguen');
reset role;
insert into auth.users select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid, '{}' from generate_series(1, 11) n;
insert into public.miembros (grupo_id, usuario_id)
  select :'g', ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid from generate_series(1, 10) n;
set role authenticated;
select prueba.soy('00000000-0000-4000-9000-000000000011');
select prueba.falla(format($$ select public.unirse_a_grupo(%L) $$, :'c'), 'caben 12');
select prueba.soy(:eva);
select prueba.ok(public.unirse_a_grupo(:'c') = :'g', 'quien ya está puede volver a usar el código');
select prueba.soy(:ana);
select public.eliminar_grupo(:'g');
reset role;
select prueba.ok((select count(*) = 0 from public.grupos) and (select count(*) = 0 from public.miembros)
  and (select count(*) = 0 from public.partidas) and (select count(*) = 0 from public.casillas), 'eliminar lo borra todo');
select prueba.ok((select pubinsert and pubupdate and not pubdelete from pg_publication where pubname = 'supabase_realtime'), 'los borrados no se difunden');
-- Borrar un bingo terminado: solo los administradores
select prueba.soy(:ana);
select public.crear_grupo('Borrar') as g \gset
select codigo as c from public.grupos where id = :'g' \gset
select prueba.soy(:luis);
select public.unirse_a_grupo(:'c');
select prueba.soy(:eva);
select public.unirse_a_grupo(:'c');
select prueba.soy(:ana);
select public.cambiar_administrador(:'g', :eva, true);
select public.crear_partida(:'g', 'X', array_fill('a'::text, '{16}')) as p \gset
select prueba.falla(format($$ select public.eliminar_partida(%L) $$, :'p'), 'todavía no ha empezado');
select public.empezar_partida(:'p');
select public.marcar_casilla(:'p', 0, true);
select prueba.falla(format($$ select public.eliminar_partida(%L) $$, :'p'), 'ya ha empezado');
select public.cerrar_partida(:'p');
select prueba.soy(:luis);
select prueba.falla(format($$ select public.eliminar_partida(%L) $$, :'p'), 'Solo el administrador');
select prueba.soy(:eva);
select actualizado_en as antes from public.grupos where id = :'g' \gset
select public.eliminar_partida(:'p');
select prueba.ok((select count(*) = 0 from public.partidas where id = :'p')
  and (select count(*) = 0 from public.casillas where partida_id = :'p'), 'el bingo se borra con sus casillas');
select prueba.ok((select actualizado_en > :'antes' from public.grupos where id = :'g'), 'al borrar un bingo, el grupo avisa');

-- Borrar la cuenta: los grupos con más gente pasan a otra persona y los demás desaparecen
select prueba.soy(:ana);
select public.crear_partida(:'g', 'Y', array_fill('a'::text, '{16}')) as p \gset
select public.empezar_partida(:'p');
select public.marcar_casilla(:'p', 3, true);
select public.crear_grupo('Sola') as sola \gset
select public.eliminar_cuenta();
reset role;
select prueba.ok((select count(*) = 0 from auth.users where id = :ana) and (select count(*) = 0 from public.perfiles where id = :ana)
  and (select count(*) = 0 from public.miembros where usuario_id = :ana), 'la cuenta desaparece entera');
select prueba.ok((select count(*) = 0 from public.grupos where id = :'sola'), 'el grupo sin nadie más se borra');
select prueba.ok((select administrador = :eva from public.grupos where id = :'g'), 'el grupo pasa a su otra administradora');
select prueba.ok((select not es_admin from public.miembros where grupo_id = :'g' and usuario_id = :eva), 'quien lo hereda ya no es una administradora más');
select prueba.ok((select marcada_en is not null and marcada_por is null from public.casillas where partida_id = :'p' and posicion = 3), 'la marca sigue, sin nombre');
set role authenticated;
select prueba.soy(:luis);
select public.eliminar_cuenta();
select prueba.soy(:eva);
select prueba.ok((select count(*) = 1 from public.miembros) and (select administrador = :eva from public.grupos), 'si se va un jugador, el grupo no cambia de manos');
select prueba.soy('');
select prueba.falla($$ select public.eliminar_cuenta() $$, 'ninguna sesión');
reset role;

set role anon;
select prueba.falla($$ select public.eliminar_cuenta() $$, 'permission denied');
select prueba.falla($$ select public.eliminar_partida(null) $$, 'permission denied');
select prueba.falla($$ select * from public.grupos $$, 'permission denied');
select prueba.falla($$ select public.crear_grupo('x') $$, 'permission denied');
select prueba.falla($$ select public.cambiar_administrador(null, null, true) $$, 'permission denied');
select prueba.falla($$ select public.expulsar_miembro(null, null) $$, 'permission denied');
select prueba.falla($$ select public.cambiar_codigo(null) $$, 'permission denied');
\echo TODO CORRECTO
