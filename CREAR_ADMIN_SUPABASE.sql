-- CECyTO Vial | Autorizar una cuenta administradora
-- 1) Sustituye el correo por el Gmail real del administrador.
-- 2) Ejecuta este bloque en Supabase > SQL Editor ANTES de crear la cuenta.
-- 3) Después crea el usuario en Authentication > Users > Add user.
-- 4) No escribas aquí la contraseña. Créala directamente en Supabase.

insert into public.admin_allowlist (email)
values (lower('TU_GMAIL@gmail.com'))
on conflict (email) do nothing;

-- Si ese usuario YA existía en Authentication antes de agregarlo a la lista,
-- este bloque actualiza su perfil. Si aún no existe, el trigger lo hará al crearlo.
update public.profiles p
set role = 'admin'
from auth.users u
where u.id = p.id
  and lower(u.email) = lower('TU_GMAIL@gmail.com');

-- Verifica que el perfil tenga rol admin (debe aparecer una fila).
select p.id, p.full_name, p.role, u.email
from public.profiles p
join auth.users u on u.id = p.id
where lower(u.email) = lower('TU_GMAIL@gmail.com');
