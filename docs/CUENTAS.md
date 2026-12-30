# 👤 Cuentas y panel de administración

El juego guarda las partidas en [Supabase](https://supabase.com), que tiene un plan gratuito. Mientras no se configure, funciona como siempre: sin cuentas y con la partida en el navegador.

## 1. Crear el proyecto

1. Regístrate en https://supabase.com y pulsa **New project**. Elige una región europea.
2. Abre **SQL Editor**, pega todo el contenido de [`supabase/schema.sql`](../supabase/schema.sql) y pulsa **Run**.

## 2. Permitir la dirección del juego

En **Authentication → URL Configuration**:

- **Site URL:** `https://gabri15.github.io/CodeFarm-3D/`
- **Redirect URLs:** añade `https://gabri15.github.io/CodeFarm-3D/**`

## 3. Decidir cómo se confirma el correo

El servicio de correo incluido en Supabase [solo escribe a miembros del proyecto y muy pocas veces por hora](https://supabase.com/docs/guides/auth/auth-smtp). Hay dos opciones:

- **Sin correos (lo más sencillo):** en **Authentication → Sign In / Providers → Email**, desactiva **Confirm email**. Cada jugador entra nada más registrarse. No funcionará «He olvidado la contraseña», y nadie comprueba que el correo sea suyo.
- **Con correos:** configura un servidor propio en **Authentication → Emails → SMTP Settings**.

En la misma pantalla puedes subir la longitud mínima de la contraseña a 8, como pide el juego.

## 4. Conectar el juego

La URL y la clave se guardan en los secretos de GitHub, no en el código.

1. En los ajustes del proyecto de Supabase, copia la **URL** (`https://….supabase.co`) y la clave pública (**publishable** o **anon**).
2. En GitHub, abre **Settings → Secrets and variables → Actions** y crea dos secretos con **New repository secret**:
   - `SUPABASE_URL`: la URL.
   - `SUPABASE_KEY`: la clave pública.
3. En **Actions**, abre **Publicar en GitHub Pages** y pulsa **Run workflow**. El juego se publica con cuentas.

El paso `check-cloud` de esa ejecución avisa si falta algo en Supabase. Para quitar las cuentas, borra los dos secretos y vuelve a publicar.

> ⚠️ **La clave pública no llega a ser secreta.** El navegador la necesita para conectarse, así que cualquiera puede verla en la web publicada, aunque no esté en el repositorio. Está pensada para eso: lo que protege los datos son los permisos de `schema.sql`. La clave **secret** o **service_role** sí da acceso total: no la uses aquí. Si se pone por error, la publicación se detiene.

## 5. Nombrar administradores

1. Crea tu cuenta en el juego.
2. En **SQL Editor**, ejecuta esta línea con tu correo:

```sql
insert into public.admins select id from auth.users where email = 'tu-correo@ejemplo.com' on conflict do nothing;
```

3. Abre https://gabri15.github.io/CodeFarm-3D/admin.html. También hay un enlace al pulsar tu nombre dentro del juego.

## 6. Entrar con Google (opcional)

El botón aparece solo cuando se activa en Supabase.

1. En [Google Cloud Console](https://console.cloud.google.com), crea un proyecto, configura la pantalla de consentimiento y crea un **ID de cliente de OAuth** de tipo **Aplicación web**.
2. En **URI de redirección autorizados**, pon la que muestra Supabase en **Authentication → Sign In / Providers → Google** (`https://….supabase.co/auth/v1/callback`).
3. Copia el ID y el secreto de Google en esa misma pantalla de Supabase y activa el proveedor.

## Qué se guarda

| Tabla | Contenido |
| --- | --- |
| `profiles` | Nombre de jugador, alta y última visita. También el alias y la frase de quien aparece en la clasificación |
| `saves` | La partida completa, incluido el código de cada misión |
| `playtime` | Segundos jugados cada día |
| `events` | Fecha de cada misión, estrella, reto, compra y logro |
| `marks` | Mejores ciclos y líneas de cada misión y de cada reto diario |
| `leagues` | Grupo y división de cada jugador, por semana |
| `admins` | Quién puede ver el panel |

El correo y la contraseña los guarda Supabase, y la contraseña va cifrada con un hash.

## Clasificación

Incluye el muro de la fama, la tabla del reto, las ligas y la comparación de programas.

- **Si ya tenías la base de datos preparada, ejecuta otra vez `supabase/schema.sql` entero** en el SQL Editor. No borra nada. Hasta entonces, el juego sigue guardando las partidas y la ventana de la clasificación avisa de que falta este paso.
- **No necesita tareas programadas.** Los grupos se forman cuando alguien consigue su primer punto de la semana, y los ascensos se calculan al entrar en la siguiente.
- **La frase es libre.** Se rechazan los enlaces y los correos, pero no hay filtro de insultos. En el panel de administración, la columna **Alias y frase** las enseña todas. Pulsa a un jugador y después **Retirar de la clasificación** para que nadie más lo vea. Se puede deshacer.
- **Para entrar en el muro** hacen falta 10 minutos de juego con la cuenta.
- **Las marcas empiezan de cero:** antes no se guardaban ciclos ni líneas. Se apuntan al volver a superar cada misión.

## Dar de baja a un jugador

En el panel de administración, pulsa al jugador y después **Dar de baja**. Se borran la cuenta y todos sus datos, y no se puede deshacer. Si tiene el juego abierto, se le avisa y se cierra su sesión.

- Los administradores (🛡️) no se pueden borrar desde el panel. Para quitar el permiso a uno, borra su fila de la tabla `admins`.
- La baja no impide que esa persona se registre otra vez.
- **Si preparaste la base de datos antes de que existiera esta opción**, vuelve a ejecutar `supabase/schema.sql` entero en el SQL Editor. No borra nada.

## Límites

- **Las trampas son posibles.** El juego se ejecuta en el navegador, así que alguien con conocimientos puede enviar una partida falsa. El servidor sí comprueba el tiempo jugado y la fecha de los retos, pero no repite los programas: los ciclos y las líneas son los que envía el navegador. Si una marca es imposible, retira al jugador desde el panel. No uses la clasificación para poner notas.
- **El plan gratuito se pausa** tras [una semana sin actividad](https://supabase.com/pricing). Se reactiva desde el panel de Supabase. Mientras tanto, se puede jugar sin cuenta.
- **Política de privacidad:** está en `privacy.html` y sus textos, en el grupo `privacy` de `src/i18n/`. Si cambias lo que se guarda, actualízala.
- **Datos personales:** se guardan correos y nombres. Si juegan menores o lo usas en un centro, consulta antes con quien lleve la protección de datos.
