-- Borrar la propia cuenta y borrar un bingo terminado.

-- Quien borra su cuenta no se lleva los grupos en los que hay más gente: pasan a otra persona.
-- Sus fotos las borra antes la app, porque los archivos solo se pueden quitar desde el almacén.
create function public.eliminar_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_yo constant uuid := auth.uid();
  v_grupo uuid;
  v_heredero uuid;
begin
  if v_yo is null then raise exception 'No hay ninguna sesión abierta.'; end if;
  for v_grupo in
    select g.id from public.grupos g
    where g.administrador = v_yo
      or exists (select 1 from public.miembros m where m.grupo_id = g.id and m.usuario_id = v_yo)
    order by g.id for update of g
  loop
    delete from public.miembros where grupo_id = v_grupo and usuario_id = v_yo;
    -- Primero los administradores y, entre iguales, quien lleve más tiempo.
    select usuario_id into v_heredero from public.miembros
    where grupo_id = v_grupo
    order by es_admin desc, unido_en, usuario_id
    limit 1;
    if v_heredero is null then
      delete from public.grupos where id = v_grupo;
      continue;
    end if;
    update public.miembros set es_admin = false
    where grupo_id = v_grupo and usuario_id = v_heredero
      and exists (select 1 from public.grupos where id = v_grupo and administrador = v_yo);
    update public.grupos set
      administrador = case when administrador = v_yo then v_heredero else administrador end,
      actualizado_en = clock_timestamp()
    where id = v_grupo;
  end loop;
  -- Con la cuenta se van el correo, la contraseña y el perfil. Las casillas que marcó siguen
  -- marcadas, pero sin decir por quién.
  delete from auth.users where id = v_yo;
end;
$$;

-- Es la forma de quitar una frase que no debería estar cuando la partida ya no se puede corregir.
create function public.eliminar_partida(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.partidas;
begin
  v := privado.bloquear_partida(p_partida, 'terminada', true);
  delete from public.partidas where id = p_partida;
  -- Los borrados no se avisan: se avisa de que el grupo ha cambiado.
  update public.grupos set actualizado_en = clock_timestamp() where id = v.grupo_id;
end;
$$;

revoke all on function public.eliminar_cuenta(), public.eliminar_partida(uuid) from public, anon;
grant execute on function public.eliminar_cuenta(), public.eliminar_partida(uuid) to authenticated;
