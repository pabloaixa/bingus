-- Quien creó el grupo puede hacer administradores a otros miembros: preparan, empiezan, corrigen y
-- cierran bingos, y cambian la foto del grupo. Eliminarlo y nombrar administradores sigue siendo solo suyo.

alter table public.miembros add column es_admin boolean not null default false;

create function privado.es_creador(p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupos
    where id = p_grupo and administrador = (select auth.uid())
  );
$$;
revoke all on function privado.es_creador(uuid) from public;

create or replace function privado.es_administrador(p_grupo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_creador(p_grupo) or exists (
    select 1 from public.miembros
    where grupo_id = p_grupo and usuario_id = (select auth.uid()) and es_admin
  );
$$;

create function public.cambiar_administrador(p_grupo uuid, p_usuario uuid, p_admin boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_creador(p_grupo) then
    raise exception 'Solo quien creó el grupo puede hacer eso.';
  end if;
  update public.miembros set es_admin = p_admin where grupo_id = p_grupo and usuario_id = p_usuario;
  if not found then raise exception 'Esa persona ya no está en el grupo.'; end if;
end;
$$;

create or replace function public.salir_de_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if privado.es_creador(p_grupo) then
    raise exception 'El grupo es tuyo: para dejarlo tienes que eliminarlo.';
  end if;
  delete from public.miembros where grupo_id = p_grupo and usuario_id = auth.uid();
end;
$$;

create or replace function public.eliminar_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_creador(p_grupo) then
    raise exception 'Solo quien creó el grupo puede hacer eso.';
  end if;
  delete from public.grupos where id = p_grupo;
end;
$$;

-- Cada persona maneja su carpeta, y los administradores la de su grupo.
create or replace function privado.puede_con_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case split_part(p_ruta, '/', 1)
    when 'perfiles' then split_part(p_ruta, '/', 2) = (select auth.uid())::text
    when 'grupos' then exists (
      select 1 from public.grupos
      where id::text = split_part(p_ruta, '/', 2) and privado.es_administrador(id)
    )
    else false
  end;
$$;

revoke all on function public.cambiar_administrador(uuid, uuid, boolean) from public, anon;
grant execute on function public.cambiar_administrador(uuid, uuid, boolean) to authenticated;
