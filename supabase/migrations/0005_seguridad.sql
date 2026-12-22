-- Expulsar a un miembro, cambiar el código de invitación, un máximo de fotos por persona y
-- avisos en directo que solo llegan a quien está en el grupo.

-- Código de invitación ------------------------------------------------------------

create function privado.codigo_al_azar() returns text
language plpgsql volatile set search_path = '' as $$
declare
  -- Sin caracteres que se confundan al dictarlos (0/O, 1/I/L).
  letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  -- Los bytes 0-5 y 9-15 de un UUID v4 son aleatorios.
  bytes constant bytea := uuid_send(gen_random_uuid());
  v_codigo text := '';
begin
  for i in 0..7 loop
    v_codigo := v_codigo || substr(letras, 1 + get_byte(bytes, case when i < 6 then i else i + 3 end) % 31, 1);
  end loop;
  return v_codigo;
end;
$$;

create or replace function public.crear_grupo(p_nombre text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if char_length(trim(coalesce(p_nombre, ''))) not between 1 and 40 then
    raise exception 'El nombre del grupo debe tener entre 1 y 40 caracteres.';
  end if;
  loop
    insert into public.grupos (nombre, codigo, administrador)
    values (trim(p_nombre), privado.codigo_al_azar(), auth.uid())
    on conflict (codigo) do nothing
    returning id into v_id;
    exit when v_id is not null;
  end loop;
  insert into public.miembros (grupo_id, usuario_id) values (v_id, auth.uid());
  return v_id;
end;
$$;

-- Deja sin valor el código anterior y los enlaces que lo llevan.
create function privado.renovar_codigo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  loop
    begin
      update public.grupos set codigo = privado.codigo_al_azar() where id = p_grupo;
      return;
    exception when unique_violation then
      -- Ya lo tiene otro grupo: se prueba con otro.
    end;
  end loop;
end;
$$;

create function public.cambiar_codigo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_creador(p_grupo) then
    raise exception 'Solo quien creó el grupo puede hacer eso.';
  end if;
  perform privado.renovar_codigo(p_grupo);
end;
$$;

-- Expulsar ------------------------------------------------------------------------

-- También cambia el código: quien sale lo conoce y podría volver a entrar.
create function public.expulsar_miembro(p_grupo uuid, p_usuario uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_creador(p_grupo) then
    raise exception 'Solo quien creó el grupo puede hacer eso.';
  end if;
  if p_usuario = auth.uid() then
    raise exception 'El grupo es tuyo: para dejarlo tienes que eliminarlo.';
  end if;
  -- Se bloquea el grupo para que no pueda volver a entrar antes de que cambie el código.
  perform 1 from public.grupos where id = p_grupo for update;
  delete from public.miembros where grupo_id = p_grupo and usuario_id = p_usuario;
  if not found then raise exception 'Esa persona ya no está en el grupo.'; end if;
  perform privado.renovar_codigo(p_grupo);
end;
$$;

-- Avisos en directo ----------------------------------------------------------------

-- Supabase no puede comprobar quién debe recibir un borrado y se lo manda a cualquiera con cuenta.
-- En su lugar, al salir alguien cambia el grupo, y ese aviso solo llega a sus miembros.
alter publication supabase_realtime set (publish = 'insert, update');

alter table public.grupos add column actualizado_en timestamptz not null default now();

create or replace function public.salir_de_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if privado.es_creador(p_grupo) then
    raise exception 'El grupo es tuyo: para dejarlo tienes que eliminarlo.';
  end if;
  delete from public.miembros where grupo_id = p_grupo and usuario_id = auth.uid();
  if found then
    update public.grupos set actualizado_en = clock_timestamp() where id = p_grupo;
  end if;
end;
$$;

-- Fotos ------------------------------------------------------------------------------

-- La app borra la foto anterior al cambiarla, así que nadie necesita guardar tantas.
create function privado.puede_subir_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.puede_con_foto(p_ruta) and (
    select count(*) from storage.objects
    where bucket_id = 'fotos' and owner_id = (select auth.uid())::text
  ) < 40;
$$;

alter policy "fotos: subir las propias" on storage.objects
  with check (bucket_id = 'fotos' and privado.puede_subir_foto(name));

-- Permisos ---------------------------------------------------------------------------

revoke all on function
  privado.codigo_al_azar(), privado.renovar_codigo(uuid), privado.puede_subir_foto(text)
from public;
grant execute on function privado.puede_subir_foto(text) to authenticated;

revoke all on function public.cambiar_codigo(uuid), public.expulsar_miembro(uuid, uuid) from public, anon;
grant execute on function public.cambiar_codigo(uuid), public.expulsar_miembro(uuid, uuid) to authenticated;
