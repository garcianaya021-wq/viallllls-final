-- CECyTO Vial | Sincronizar usuarios existentes y habilitar edición/eliminación
-- Ejecutar UNA SOLA VEZ en Supabase > SQL Editor > New query > Run.
-- No elimina cuentas, no cambia contraseñas ni promueve usuarios existentes.

-- 1) La tabla profiles será el listado que consulta el panel administrativo.
alter table public.profiles add column if not exists email text;

-- 2) Crear perfiles faltantes para TODAS las cuentas de Supabase Auth.
-- El rol admin solo se asigna a correos previamente autorizados en admin_allowlist.
insert into public.profiles (id, email, full_name, role, created_at)
select
  u.id,
  u.email,
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(u.email, 'Usuario'), '@', 1)),
  case when exists (
    select 1 from public.admin_allowlist a where lower(a.email) = lower(u.email)
  ) then 'admin' else 'usuario' end,
  coalesce(u.created_at, now())
from auth.users u
on conflict (id) do update
set email = excluded.email;

-- 3) Mantener correo y nombre sincronizados cuando se registre una cuenta nueva.
create or replace function public.assign_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  assigned_role text := 'usuario';
  supplied_name text;
begin
  if exists (
    select 1 from public.admin_allowlist a
    where lower(a.email) = lower(new.email)
  ) then
    assigned_role := 'admin';
  end if;

  supplied_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Usuario'), '@', 1)
  );

  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, supplied_name, assigned_role)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$function$;

drop trigger if exists on_auth_user_created_cecyto on auth.users;
create trigger on_auth_user_created_cecyto
after insert on auth.users
for each row execute procedure public.assign_profile_for_new_user();

-- 4) Asegurar lectura de perfiles para administradores (y solo el propio perfil para usuarios).
alter table public.profiles enable row level security;
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_cecyto_admin());

-- 5) Edición segura del nombre visible. No permite cambiar roles ni correos.
create or replace function public.admin_update_profile_name(target_user_id uuid, new_full_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_cecyto_admin() then
    raise exception 'Acceso denegado: se requiere rol administrador.';
  end if;
  if new_full_name is null or length(trim(new_full_name)) < 2 or length(trim(new_full_name)) > 100 then
    raise exception 'El nombre debe contener entre 2 y 100 caracteres.';
  end if;
  update public.profiles set full_name = trim(new_full_name) where id = target_user_id;
  if not found then raise exception 'No se encontró el usuario solicitado.'; end if;
end;
$function$;

-- 6) Eliminación segura de cuentas normales desde Supabase Auth.
create or replace function public.admin_delete_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare target_role text;
begin
  if not public.is_cecyto_admin() then
    raise exception 'Acceso denegado: se requiere rol administrador.';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'No puedes eliminar tu propia cuenta.';
  end if;
  select role into target_role from public.profiles where id = target_user_id;
  if target_role is null then raise exception 'No se encontró el usuario solicitado.'; end if;
  if target_role = 'admin' then
    raise exception 'No se pueden eliminar cuentas administradoras desde este panel.';
  end if;
  delete from auth.users where id = target_user_id;
  if not found then raise exception 'No se pudo eliminar la cuenta.'; end if;
end;
$function$;

revoke all on function public.admin_update_profile_name(uuid, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_update_profile_name(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- Refrescar PostgREST. El panel ya no depende de admin_list_users():
-- lee directamente profiles, donde se sincronizaron todas las cuentas existentes.
notify pgrst, 'reload schema';
