# CodeFarm

Granja incremental que se juega programando un robot cuadrúpedo con Python de verdad. Para estudiantes de primero de Ingeniería Informática. Todo en español: código, textos y documentación.

## Comandos

- `npm run dev`: http://localhost:5173
- `npm run check`: tipos y pruebas. Un hook lo ejecuta al terminar cada turno si hay cambios.
- `npm run build`: genera `dist/`

## Mapa

- `src/sim/`: reglas (`granja.ts`) y árbol de desbloqueos (`arbol.ts`). Puro: sin React, navegador, `Math.random` ni fecha.
- `src/python/`: ejecuta el código del jugador y bloquea lo que no ha desbloqueado. `ejecutor.ts` funciona en Node y en el navegador; `worker.ts` y `motor.ts`, solo en el navegador.
- `src/docs/`: la ayuda que lee el jugador, en Markdown. Una página por nodo del árbol.
- `src/partida.ts`, `src/hitos.ts`: lo que se guarda en el navegador.
- `src/scene/`: terreno 3D. Solo pinta el estado.
- `src/ui/`: ventanas, editor, árbol y paneles.
- `arte/`: cómo se generaron los modelos.

## Antes de cambiar algo, lee

- Reglas, árbol y ritmo: `docs/MECANICAS.md`
- Público, aspecto y tono: `docs/DISENO.md`
- Flujo y despliegue: `docs/ARQUITECTURA.md`
- Por qué es así: `docs/DECISIONES.md`

## Normas

- Ponytail manda: primero lo que ya existe, y el cambio más pequeño que funcione.
- Una regla nueva del juego va en `src/sim/granja.ts` con su prueba. Si añade un comando, se declara en `COMANDOS`: de ahí salen la guía y el autocompletado.
- El público es adulto y técnico: textos precisos, con el término correcto explicado la primera vez. Nada infantil, ni mascotas, ni felicitaciones.
- Un nodo nuevo necesita su página en `src/docs/`. Las pruebas ejecutan todos los ejemplos con lo que se tiene desbloqueado al llegar a ellos.
- Quien cambia una regla actualiza `docs/MECANICAS.md` en el mismo cambio. Quien toma una decisión difícil de deshacer la apunta en `docs/DECISIONES.md`.
- De The Farmer Was Replaced se toma la distribución de ventanas y la idea incremental. No su aspecto, nombres, textos, cultivos ni reglas.
- El trabajo va en ramas. `main` es la versión de Gabri.
