-- ============================================================
-- CECyTO VIAL | ESQUEMA Y POLÍTICAS DE SEGURIDAD
-- Compatible con Supabase Auth + RLS.
-- Script idempotente en tablas/políticas: no borra registros.
-- Antes de ejecutar: sustituye los correos de ejemplo de admin_allowlist.
-- NUNCA publiques la clave service_role en el frontend.
-- ============================================================

create extension if not exists pgcrypto;

-- 1. Lista privada de administradores
create table if not exists public.admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Sustituye estos correos por los correos reales autorizados.
-- Si ya configuraste tu lista, conserva tus registros y no uses estos ejemplos.
-- insert into public.admin_allowlist(email) values
-- ('admin1@tucorreo.com'), ('admin2@tucorreo.com'), ('admin3@tucorreo.com')
-- on conflict (email) do nothing;

-- 2. Perfiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Usuario',
  role text not null default 'usuario' check (role in ('usuario','admin')),
  created_at timestamptz not null default now()
);

-- 3. Vehículos
create table if not exists public.vehiculos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  marca text not null,
  modelo text not null,
  anio integer not null check (anio between 1950 and 2035),
  placas text not null,
  color text,
  created_at timestamptz not null default now()
);

-- 4. Reglamento
create table if not exists public.reglamento (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  articulo text,
  categoria text not null default 'General',
  contenido text not null,
  fuente text not null default 'Fuente oficial',
  fuente_url text,
  created_at timestamptz not null default now()
);

-- 5. Infracciones / catálogo preventivo
create table if not exists public.faltas_viales (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text not null default 'Conducta',
  descripcion text not null,
  recomendacion text not null,
  created_at timestamptz not null default now()
);

-- 6. Resultados de evaluaciones
create table if not exists public.resultados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  aciertos integer not null check (aciertos >= 0),
  total_preguntas integer not null check (total_preguntas > 0),
  porcentaje integer not null check (porcentaje between 0 and 100),
  created_at timestamptz not null default now()
);

-- 7. Reportes comunitarios
create table if not exists public.reportes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  localidad text not null,
  descripcion text not null,
  fecha_evento date,
  estado text not null default 'Recibido'
    check (estado in ('Recibido','En revisión','Atendido')),
  created_at timestamptz not null default now()
);

-- Si la tabla reportes ya existía, agrega de forma segura las columnas faltantes.
alter table public.reportes add column if not exists fecha_evento date;
alter table public.reportes add column if not exists estado text default 'Recibido';
alter table public.reportes add column if not exists created_at timestamptz default now();

-- 8. Trigger: crear el perfil al registrarse.
create or replace function public.assign_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_role text := 'usuario';
  supplied_name text;
begin
  if exists (
    select 1
    from public.admin_allowlist a
    where lower(a.email) = lower(new.email)
  ) then
    assigned_role := 'admin';
  end if;

  supplied_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Usuario'), '@', 1)
  );

  insert into public.profiles(id, full_name, role)
  values (new.id, supplied_name, assigned_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_cecyto on auth.users;
create trigger on_auth_user_created_cecyto
after insert on auth.users
for each row execute procedure public.assign_profile_for_new_user();

-- 9. Función privada de autorización administrativa.
create or replace function public.is_cecyto_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

-- 10. Activar RLS.
alter table public.admin_allowlist enable row level security;
alter table public.profiles enable row level security;
alter table public.vehiculos enable row level security;
alter table public.reglamento enable row level security;
alter table public.faltas_viales enable row level security;
alter table public.resultados enable row level security;
alter table public.reportes enable row level security;

-- 11. Permisos SQL. RLS sigue controlando qué filas puede ver cada usuario.
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.vehiculos to authenticated;
grant select, insert, update, delete on public.reglamento to authenticated;
grant select, insert, update, delete on public.faltas_viales to authenticated;
grant select, insert on public.resultados to authenticated;
grant select, insert, update on public.reportes to authenticated;
grant execute on function public.is_cecyto_admin() to authenticated;

-- 12. Políticas de perfiles: cada usuario ve su perfil; admin ve todos.
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_cecyto_admin());

-- No crear INSERT/UPDATE/DELETE para perfiles desde el navegador.
-- El trigger es el único mecanismo de creación y asignación inicial de rol.

-- 13. Vehículos: cada usuario administra solo los suyos.
drop policy if exists vehicles_select_own_or_admin on public.vehiculos;
create policy vehicles_select_own_or_admin
on public.vehiculos for select to authenticated
using (user_id = (select auth.uid()) or public.is_cecyto_admin());

drop policy if exists vehicles_insert_own on public.vehiculos;
create policy vehicles_insert_own
on public.vehiculos for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists vehicles_update_own on public.vehiculos;
create policy vehicles_update_own
on public.vehiculos for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists vehicles_delete_own on public.vehiculos;
create policy vehicles_delete_own
on public.vehiculos for delete to authenticated
using (user_id = (select auth.uid()));

-- 14. Reglamento: lectura a usuarios autenticados; escritura solo admin.
drop policy if exists rules_read_authenticated on public.reglamento;
create policy rules_read_authenticated
on public.reglamento for select to authenticated
using (true);

drop policy if exists rules_admin_write on public.reglamento;
create policy rules_admin_write
on public.reglamento for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- 15. Infracciones: lectura a usuarios autenticados; escritura solo admin.
drop policy if exists faults_read_authenticated on public.faltas_viales;
create policy faults_read_authenticated
on public.faltas_viales for select to authenticated
using (true);

drop policy if exists faults_admin_write on public.faltas_viales;
create policy faults_admin_write
on public.faltas_viales for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- 16. Resultados: cada usuario guarda y consulta los suyos.
drop policy if exists results_select_own_or_admin on public.resultados;
create policy results_select_own_or_admin
on public.resultados for select to authenticated
using (user_id = (select auth.uid()) or public.is_cecyto_admin());

drop policy if exists results_insert_own on public.resultados;
create policy results_insert_own
on public.resultados for insert to authenticated
with check (user_id = (select auth.uid()));

-- 17. Reportes: cada usuario registra y consulta los suyos; admin consulta y actualiza todos.
drop policy if exists reports_select_own_or_admin on public.reportes;
create policy reports_select_own_or_admin
on public.reportes for select to authenticated
using (user_id = (select auth.uid()) or public.is_cecyto_admin());

drop policy if exists reports_insert_own on public.reportes;
create policy reports_insert_own
on public.reportes for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists reports_admin_update on public.reportes;
create policy reports_admin_update
on public.reportes for update to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- 18. La tabla admin_allowlist permanece sin políticas para el navegador.
-- No conceder acceso a anon ni authenticated sobre esa tabla.
-- ============================================================
-- FIN. No desactivar RLS ni publicar service_role.
-- ============================================================

-- ============================================================
-- 19. PERMISOS ADICIONALES PARA EL PANEL ADMINISTRADOR
-- Ejecutar después del esquema anterior. No elimina información.
-- Los usuarios conservan sus permisos propios; el administrador
-- puede gestionar registros operativos desde el panel.
-- ============================================================

grant delete on public.reportes to authenticated;
grant delete on public.resultados to authenticated;
grant update, delete on public.vehiculos to authenticated;

-- Administración de vehículos (incluye registros de cualquier usuario).
drop policy if exists vehicles_admin_manage on public.vehiculos;
create policy vehicles_admin_manage
on public.vehiculos for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- Administración de resultados de evaluaciones.
drop policy if exists results_admin_manage on public.resultados;
create policy results_admin_manage
on public.resultados for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- Administración completa de reportes comunitarios.
drop policy if exists reports_admin_manage on public.reportes;
create policy reports_admin_manage
on public.reportes for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- Nota de seguridad: perfiles y cuentas de autenticación no se eliminan
-- desde el navegador. Para borrar una cuenta Auth se requiere una operación
-- administrativa en servidor (service_role), nunca exponer esa clave al frontend.

-- ============================================================
-- 20. PANEL ADMINISTRATIVO AMPLIADO (migración segura e idempotente)
-- ============================================================

-- Correo visible para que administración pueda identificar perfiles.
alter table public.profiles add column if not exists email text;
update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and (p.email is null or p.email = '');

-- Contenido adicional editable de Seguridad Vial.
create table if not exists public.temas_seguridad (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  categoria text not null default 'Prevención',
  descripcion text not null,
  explicacion text,
  ejemplo text,
  pasos_practicos text,
  imagen text,
  fuente_url text,
  publicado boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.temas_seguridad enable row level security;
grant select on public.temas_seguridad to authenticated;
grant insert, update, delete on public.temas_seguridad to authenticated;

drop policy if exists safety_topics_read_published on public.temas_seguridad;
create policy safety_topics_read_published
on public.temas_seguridad for select to authenticated
using (publicado = true or public.is_cecyto_admin());

drop policy if exists safety_topics_admin_manage on public.temas_seguridad;
create policy safety_topics_admin_manage
on public.temas_seguridad for all to authenticated
using (public.is_cecyto_admin())
with check (public.is_cecyto_admin());

-- Actualizar el trigger para guardar también el correo del usuario.
create or replace function public.assign_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
  insert into public.profiles(id, full_name, role, email)
  values (new.id, supplied_name, assigned_role, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

-- Función acotada: el administrador solo puede cambiar el nombre visible,
-- nunca promover perfiles ni alterar roles desde el navegador.
create or replace function public.admin_update_profile_name(target_user_id uuid, new_full_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_cecyto_admin() then
    raise exception 'Acceso denegado: se requiere rol administrador.';
  end if;
  if new_full_name is null or length(trim(new_full_name)) < 2 or length(trim(new_full_name)) > 100 then
    raise exception 'El nombre debe contener entre 2 y 100 caracteres.';
  end if;
  update public.profiles
  set full_name = trim(new_full_name)
  where id = target_user_id;
  if not found then
    raise exception 'No se encontró el perfil solicitado.';
  end if;
end;
$$;

grant execute on function public.admin_update_profile_name(uuid, text) to authenticated;

-- La lista de autorización sigue siendo privada; solo el trigger la consulta.
revoke all on public.admin_allowlist from anon, authenticated;


-- Eliminación controlada de cuentas normales desde el panel.
-- No permite borrarse a sí mismo ni eliminar cuentas con rol admin.
create or replace function public.admin_delete_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare target_role text;
begin
  if not public.is_cecyto_admin() then
    raise exception 'Acceso denegado: se requiere rol administrador.';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'No puedes eliminar tu propia cuenta desde este panel.';
  end if;
  select role into target_role from public.profiles where id = target_user_id;
  if target_role is null then
    raise exception 'No se encontró el usuario solicitado.';
  end if;
  if target_role = 'admin' then
    raise exception 'Por seguridad, las cuentas administradoras no se eliminan desde el panel.';
  end if;
  delete from auth.users where id = target_user_id;
  if not found then
    raise exception 'No se pudo eliminar la cuenta.';
  end if;
end;
$$;

grant execute on function public.admin_delete_user(uuid) to authenticated;
-- CECyTO Vial | Reparación de listado y gestión de usuarios
-- Ejecutar UNA vez en Supabase > SQL Editor > New query.
-- No elimina ni modifica las cuentas existentes.

create or replace function public.admin_list_users()
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_cecyto_admin() then
    raise exception 'Acceso denegado: se requiere rol administrador.';
  end if;

  return query
  select
    u.id,
    u.email::text,
    coalesce(nullif(trim(p.full_name), ''), split_part(coalesce(u.email, 'Usuario'), '@', 1)),
    coalesce(p.role, 'usuario'),
    u.created_at
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Asegurar que las funciones de edición y eliminación sigan disponibles
-- exclusivamente para administradores autenticados.
grant execute on function public.admin_update_profile_name(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

notify pgrst, 'reload schema';
