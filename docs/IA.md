# Trabajar con IA

El proyecto también es una prueba de concepto: que cualquiera del equipo abra Claude Code aquí y trabaje con las mismas reglas.

| Pieza | Qué hace |
|---|---|
| `CLAUDE.md` | Contexto que se carga en cada sesión. Corto: enlaza a `docs/` en vez de repetirlo |
| `docs/*.md` | Lo que se consulta cuando hace falta |
| Ponytail | Plugin que empuja a la solución más pequeña que funcione. Lo activa `.claude/settings.json` |
| `.claude/hooks/comprobar.mjs` | Al terminar un turno con cambios en el código, pasa tipos y pruebas. Si fallan, devuelve el error a Claude para que lo arregle |
| `.claude/launch.json` | Permite a Claude arrancar la web y probarla |

La primera vez, Claude Code pide confiar en la carpeta y ofrece instalar Ponytail. Los hooks ejecutan código en tu equipo: revisa los cambios en `.claude/` como cualquier otro código.

Ajustes personales, en `.claude/settings.local.json`, que no se sube.

## Órdenes útiles

- `/ponytail-review`: busca código de más en los cambios
- `/ponytail-debt`: lista los atajos marcados con `ponytail:`
- `/code-review`: busca errores
