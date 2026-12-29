# Arquitectura

```text
Página (React)                               Worker
┌───────────────────────────┐   ejecutar    ┌──────────────────────────┐
│ ui/      ventanas, árbol  │ ────────────▶ │ python/worker.ts         │
│ docs/    ayuda del juego  │   comprar     │   Pyodide (CPython)      │
│ scene/   terreno 3D       │               │   python/ejecutor.ts     │
│ python/motor.ts           │ ◀──────────── │   sim/granja.ts, arbol.ts│
└───────────────────────────┘ estado, print └──────────────────────────┘
             │
             └── memoria compartida: pausa, paso, detener, comprar ──▶
```

1. El jugador pulsa ▶. `motor.ts` manda todos los archivos al Worker.
2. `ejecutor.ts` analiza el código. Si usa algo sin desbloquear, no lo ejecuta y dice qué nodo falta.
3. Escribe los archivos en el disco virtual de Pyodide y ejecuta el elegido.
4. Cada comando (`mover`, `sembrar`…) llama a `Granja.ejecutar`, que aplica la regla y cuenta los ciclos.
5. Tras cada acción, el Worker publica el estado y cuánto dura, y se frena ese tiempo. La página solo pinta.
6. Si algo falla, `python/explicar.ts` convierte el error en una explicación.

## Quién manda en cada cosa

- **La granja vive en el Worker.** La página tiene una copia para pintar y nunca la modifica. Las compras se piden por memoria compartida, así que funcionan con el programa en marcha o en pausa.
- **Los ciclos miden el juego; los milisegundos, solo la animación.** La mejora de velocidad no cambia ningún resultado.
- **Todo sale de la semilla.** Mismo programa, misma semilla y mismo estado inicial dan el mismo resultado. Es lo que permitirá validar marcas en el servidor. También `random`: se siembra con la semilla de la granja y el ciclo.

## Estado en la página

Dos almacenes fuera de React (`almacen.ts`): `Motor`, lo que está pasando ahora, y `PartidaGuardada`, lo que persiste (granja, archivos, ventanas e hitos). Los componentes se suscriben con `useAlmacen` a la parte que necesitan. Elegir de más se paga en fluidez: el robot llega a hacer 30 acciones por segundo.

La partida se guarda cada pocos segundos y al salir, no en cada acción.

## Detener un programa

`while True` es lo normal en este juego, así que Python bloquea el Worker sin poder leer mensajes. Se gobierna con `SharedArrayBuffer`: `frenar()` consulta la marcha en cada acción, y Pyodide consulta la interrupción incluso en bucles sin acciones. Si el programa se traga la interrupción con un `except:`, a los 1,5 s se reinicia Python con el último estado.

Tres casos más que no pueden dejar la página colgada:

- **Bucle que solo consulta** (`while not puede_recolectar(): pass`): mientras se consulta no pasan ciclos, así que no acabaría nunca. `ejecutor.ts` lo corta a las 200.000 consultas seguidas y lo explica.
- **Bucle vacío** (`while True: pass`): Python no puede detectarlo. `motor.ts` avisa si pasan 4 s sin noticias.
- **Python roto** (sin pila o sin memoria): el Worker avisa y `motor.ts` arranca otro. La granja se conserva.

## Pruebas

`npm test`. Lo que más protege:

- `python/partida.test.ts` juega la partida entera, hasta completar el árbol, solo con programas. Si un precio o una regla la deja sin salida, falla.
- `python/ejecutor.test.ts` tiene las tablas de programas correctos, errores típicos y atajos para saltarse el árbol. Un error nuevo de un alumno se añade ahí.
- `docs/docs.test.ts` ejecuta los ejemplos de la ayuda.

Pausa, paso a paso, compras en marcha y reinicios solo existen en el navegador y se comprueban a mano.

## Despliegue

`npm run build` genera una web estática en `dist/`. El servidor **debe** enviar estas cabeceras; sin ellas el navegador no permite la memoria compartida y Python no arranca:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Además hace falta HTTPS (localhost no lo necesita). Pyodide se sirve desde `dist/pyodide/`, sin CDN: unos 13 MB sin comprimir en la primera visita, más 4 MB de modelos.

## Pendiente

- **Servidor:** cuentas, grupos y ranking. Ejecutará las entregas con `ejecutor.ts`, en un proceso aislado y con límite de tiempo y memoria, porque es código ajeno: desde Python se llega a JavaScript con `import js`.
- **Guardado:** ahora está en `localStorage`. El alumno puede alterarlo, así que no sirve para competir.
- **Coste del cálculo:** solo cuestan ciclos las acciones. Los retos de eficiencia necesitarán medir también las operaciones.
