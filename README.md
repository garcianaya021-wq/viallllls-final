# CECyTO Vial — versión con contenido documentado

## Archivos principales
- `public/index.html`: interfaz, portada, autenticación y módulos.
- `public/app.js`: navegación, autenticación, consultas y operaciones de Supabase.
- `public/styles.css`: diseño visual y tarjetas ilustradas.
- `public/reglamento-data.js`: 30 fichas diferenciadas, con fundamento, explicación y ejemplo.
- `public/catalogos.js`: 25 fichas de infracciones/conductas de riesgo y 19 fichas de seguridad vial.
- `public/imagenes/`: carpetas donde se agregan las fotografías JPG.
- `database/supabase.sql`: esquema existente de base de datos.

## Qué cambió en esta actualización
1. Se rehizo el contenido de las 30 fichas de Reglamento: ya no se repite el mismo texto genérico. Cada ficha tiene explicación propia, referencia documental y aplicación cotidiana.
2. Se corrigió la fecha que aparecía erróneamente en la banda de fuentes. El PDF de Reglamento compartido indica última reforma del 3 de febrero de 2023; no se afirma que sea una versión actualizada a noviembre de 2025.
3. Se añadió el enlace al texto de la Ley estatal publicado el 21 de mayo de 2024.
4. Se explica la diferencia entre fundamento legal, interpretación didáctica y recomendación preventiva.
5. Las 25 fichas de infracciones incluyen referencias cuando hay un fundamento claro; cuando no se puede afirmar una infracción concreta, se marca como factor de riesgo/orientación y se indica que debe verificarse.
6. Las 19 fichas de seguridad vial tienen contexto y recomendaciones específicas.
7. Se mantienen los espacios para 189 imágenes JPG.
8. Se conserva la conexión existente con Supabase; no se cambió el esquema de tablas en esta actualización.

## Fuentes y precisión jurídica
Lee `FUENTES_Y_CRITERIOS.md`. Las fichas del Reglamento se basan en el PDF aportado, que indica última reforma de 3 de febrero de 2023. Antes de utilizar una ficha para sostener una multa, un trámite o una obligación actual, consulta el texto jurídico vigente y la autoridad competente. No se inventan montos de sanciones.

## Instalación
1. Haz una copia de seguridad de tu proyecto y de los datos de Supabase.
2. Descomprime el ZIP.
3. Comprueba en `public/app.js` que `SUPABASE_URL` y `SUPABASE_ANON_KEY` correspondan a tu proyecto.
4. Ejecuta el archivo actualizado `database/supabase.sql` en Supabase → SQL Editor. Es una migración idempotente: crea la tabla adicional y funciones seguras, y no borra registros existentes. Haz primero una copia de seguridad.
5. Si aún no has autorizado al administrador, sigue `database/CREAR_ADMIN_SUPABASE.sql`.
6. Abre `public/index.html` con Live Server.

## Imágenes
Consulta `INSTRUCCIONES_IMAGENES.txt` para los 189 nombres exactos y sus carpetas.


## Ampliación del Reglamento vial
Las 30 fichas de Reglamento ahora incluyen:
- explicación ampliada en lenguaje sencillo;
- indicaciones para aplicarla paso a paso;
- ejemplo cotidiano;
- error frecuente que conviene evitar;
- texto relacionado extraído del PDF del Reglamento cuando el artículo pudo identificarse;
- nota de vigencia que recuerda que el PDF indica última reforma de 3 de febrero de 2023.

En la página, cada tarjeta tiene un apartado desplegable: **“Leer explicación completa, ejemplo y fundamento”**. El usuario puede abrirlo para estudiar con más detalle sin saturar la vista inicial.

## Acceso separado de administrador
- La portada ahora muestra **COMENZAR** y **ACCESO ADMINISTRADOR**. El segundo acceso solicita exclusivamente un Gmail `@gmail.com` y contraseña.
- La cuenta administrativa debe crearse en Supabase Authentication; no existe un registro público de administradores.
- Ejecuta primero `database/supabase.sql` (incluye las políticas adicionales para operaciones administrativas).
- Después abre `database/CREAR_ADMIN_SUPABASE.sql`, reemplaza `TU_GMAIL@gmail.com` por el Gmail que usarás y ejecuta el bloque en SQL Editor.
- En Supabase ve a **Authentication → Users → Add user**, registra ese mismo Gmail y establece la contraseña. Si la cuenta ya existía, el bloque SQL también actualiza su perfil a `admin`.
- El panel incluye resumen de usuarios, artículos, reportes y vehículos; búsqueda de perfiles; edición del nombre visible y eliminación controlada de cuentas normales. No permite eliminar cuentas administradoras ni la propia cuenta.
- El administrador puede crear, editar y eliminar artículos del reglamento, infracciones y temas adicionales de seguridad vial. Los temas de seguridad publicados se muestran también en el módulo de Seguridad Vial del usuario.
- Puede editar y eliminar vehículos, consultar y eliminar resultados de evaluaciones, cambiar el estado de reportes, eliminar reportes y exportar listados CSV.
- La edición de las fichas originales que están dentro de `reglamento-data.js` y `catalogos.js` no altera esos archivos: permanecen como catálogo base. Los nuevos temas administrables se guardan en Supabase y aparecen junto al contenido existente.


## Reparación del listado de usuarios administradores

Si el panel muestra `Could not find the function public.admin_list_users`, abre
`database/REPARAR_USUARIOS_ADMIN.sql` y ejecuta TODO el archivo en Supabase SQL
Editor. El script crea la función RPC que consulta las cuentas existentes de
Supabase Auth, sincroniza los correos en `profiles` y recarga el esquema API.
Después cierra sesión y vuelve a entrar con la cuenta administradora.

La edición de nombre y eliminación de cuentas normales siguen usando funciones
RPC protegidas por el rol de administrador. No se debe colocar la clave
`service_role` en archivos JavaScript ni en el navegador.
