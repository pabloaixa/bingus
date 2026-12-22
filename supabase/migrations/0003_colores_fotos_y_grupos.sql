-- Color propio en cada grupo, fotos de perfil y de grupo, y salir de un grupo o eliminarlo.

-- Colores ----------------------------------------------------------------------

-- Es la posición en COLORES (src/lib/tema.ts). Vacío mientras la persona no lo ha elegido.
alter table public.miembros add column color smallint check (color between 0 and 11);
alter table public.miembros add constraint miembros_color_unico unique (grupo_id, color);

-- Quien ya estaba en un grupo conserva el color que le tocó por orden de llegada.
update public.miembros m set color = o.orden - 1
from (
  select grupo_id, usuario_id, row_number() over (partition by grupo_id order by unido_en, usuario_id) as orden
  from public.miembros
) o
where o.grupo_id = m.grupo_id and o.usuario_id = m.usuario_id and o.orden <= 12;

create function public.elegir_color(p_grupo uuid, p_color int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_color is null or p_color not between 0 and 11 then
    raise exception 'Ese color no existe.';
  end if;
  update public.miembros set color = p_color where grupo_id = p_grupo and usuario_id = auth.uid();
  if not found then raise exception 'No formas parte de ese grupo.'; end if;
exception when unique_violation then
  raise exception 'Ese color ya lo tiene otra persona.';
end;
$$;

-- Como cada color es de una sola persona, en un grupo caben tantas como colores.
create or replace function public.unirse_a_grupo(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  -- Se bloquea el grupo para que dos personas a la vez no ocupen la última plaza.
  select id into v_id from public.grupos
  where codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'))
  for update;
  if v_id is null then
    raise exception 'No hay ningún grupo con ese código.';
  end if;
  if privado.es_miembro(v_id) then return v_id; end if;
  if (select count(*) from public.miembros where grupo_id = v_id) >= 12 then
    raise exception 'El grupo está completo: caben 12 personas.';
  end if;
  insert into public.miembros (grupo_id, usuario_id) values (v_id, auth.uid());
  return v_id;
end;
$$;

-- Salir y eliminar ---------------------------------------------------------------

create function public.salir_de_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if privado.es_administrador(p_grupo) then
    raise exception 'El grupo es tuyo: para dejarlo tienes que eliminarlo.';
  end if;
  delete from public.miembros where grupo_id = p_grupo and usuario_id = auth.uid();
end;
$$;

-- Con el grupo se borran sus miembros, sus partidas y sus casillas.
create function public.eliminar_grupo(p_grupo uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_administrador(p_grupo) then
    raise exception 'Solo el administrador del grupo puede hacer eso.';
  end if;
  delete from public.grupos where id = p_grupo;
end;
$$;

-- Perfil y fotos -----------------------------------------------------------------

-- Ruta dentro del almacén «fotos». Vacío si no hay foto.
alter table public.perfiles add column foto text;
alter table public.grupos add column foto text;

create function public.cambiar_nombre(p_nombre text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(trim(coalesce(p_nombre, ''))) not between 1 and 30 then
    raise exception 'El nombre debe tener entre 1 y 30 caracteres.';
  end if;
  update public.perfiles set nombre = trim(p_nombre) where id = auth.uid();
end;
$$;

create function public.cambiar_foto_perfil(p_foto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_foto !~ ('^perfiles/' || auth.uid() || '/[A-Za-z0-9-]+\.jpg$') then
    raise exception 'Esa foto no es válida.';
  end if;
  update public.perfiles set foto = p_foto where id = auth.uid();
end;
$$;

create function public.cambiar_foto_grupo(p_grupo uuid, p_foto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_administrador(p_grupo) then
    raise exception 'Solo el administrador del grupo puede hacer eso.';
  end if;
  if p_foto !~ ('^grupos/' || p_grupo || '/[A-Za-z0-9-]+\.jpg$') then
    raise exception 'Esa foto no es válida.';
  end if;
  update public.grupos set foto = p_foto where id = p_grupo;
end;
$$;

-- Las fotos se ven con su dirección, que es aleatoria y nadie puede listar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, '{image/jpeg}');

-- Cada persona maneja su carpeta, y el administrador la de su grupo.
create function privado.puede_con_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case split_part(p_ruta, '/', 1)
    when 'perfiles' then split_part(p_ruta, '/', 2) = (select auth.uid())::text
    when 'grupos' then exists (
      select 1 from public.grupos
      where id::text = split_part(p_ruta, '/', 2) and administrador = (select auth.uid())
    )
    else false
  end;
$$;

create policy "fotos: subir las propias" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and privado.puede_con_foto(name));
-- Para borrar un archivo, el almacén necesita también poder leerlo.
create policy "fotos: leer las propias" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and privado.puede_con_foto(name));
create policy "fotos: borrar las propias" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and privado.puede_con_foto(name));

-- Permisos y avisos en directo -----------------------------------------------------

revoke all on function privado.puede_con_foto(text) from public;
grant execute on function privado.puede_con_foto(text) to authenticated;

revoke all on function
  public.elegir_color(uuid, int), public.salir_de_grupo(uuid), public.eliminar_grupo(uuid),
  public.cambiar_nombre(text), public.cambiar_foto_perfil(text), public.cambiar_foto_grupo(uuid, text)
from public, anon;
grant execute on function
  public.elegir_color(uuid, int), public.salir_de_grupo(uuid), public.eliminar_grupo(uuid),
  public.cambiar_nombre(text), public.cambiar_foto_perfil(text), public.cambiar_foto_grupo(uuid, text)
to authenticated;

alter publication supabase_realtime add table public.grupos;
