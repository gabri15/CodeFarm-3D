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

1. En los ajustes del proyecto de Supabase, busca la **URL** (`https://….supabase.co`) y la clave pública (**publishable** o **anon**).
2. Escríbelas en [`src/config.js`](../src/config.js) y sube el cambio a `main`. La web se publica sola.

> ⚠️ La clave pública puede estar a la vista. La clave **secret** o **service_role** da acceso total: no la pongas nunca en el repositorio.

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
| `profiles` | Nombre de jugador, alta y última visita |
| `saves` | La partida completa, incluido el código de cada misión |
| `playtime` | Segundos jugados cada día |
| `events` | Fecha de cada misión, reto, compra y logro |
| `admins` | Quién puede ver el panel |

El correo y la contraseña los guarda Supabase, y la contraseña va cifrada con un hash. Para borrar a un jugador con todos sus datos, elimínalo en **Authentication → Users**.

## Límites

- **Las trampas son posibles.** El juego se ejecuta en el navegador, así que alguien con conocimientos puede enviar una partida falsa. El servidor sí comprueba el tiempo jugado y la fecha de los retos. No uses la clasificación para poner notas.
- **El plan gratuito se pausa** tras [una semana sin actividad](https://supabase.com/pricing). Se reactiva desde el panel de Supabase. Mientras tanto, se puede jugar sin cuenta.
- **Datos personales:** se guardan correos y nombres. Si juegan menores o lo usas en un centro, consulta antes con quien lleve la protección de datos.
