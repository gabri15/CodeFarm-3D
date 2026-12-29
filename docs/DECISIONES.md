# Decisiones

Lo más nuevo, al final. Una decisión no se borra: se sustituye por otra que la cite.

## 1. React, TypeScript, Vite y Three.js (2026-12-29)

La versión anterior era JavaScript sin framework con Babylon.js. La interfaz nueva son muchas ventanas con estado propio, y React con React Three Fiber cubre ventanas y 3D con el mismo modelo. A cambio, se rehace la escena.

## 2. Python real con Pyodide (2026-12-29)

El intérprete propio no tenía `elif`, listas, `return` ni parámetros. Para una asignatura, lo aprendido debe servir fuera del juego. A cambio: unos 13 MB en la primera carga y cabeceras especiales en el servidor.

**Supone que la asignatura usa Python.** Está sin confirmar. Con C o Java habría que cambiar `src/python/`; el resto se conserva.

## 3. Simulación separada y determinista (2026-12-29)

Las reglas no conocen ni React ni el navegador. Así se prueban en milisegundos y el servidor podrá repetir una entrega para validarla.

## 4. Mecánicas propias (2026-12-29)

Nos inspira The Farmer Was Replaced, pero hay guías públicas con todas sus soluciones. Copiar sus reglas sería copiar también las respuestas.

## 5. Estética provisional (2026-12-29)

El aspecto se rediseñará más adelante con identidad de facultad. Los colores están solo en `src/ui/tema.css` y `src/scene/colores.ts`.

## 6. Primero el curso, después la granja libre (2026-12-29)

La primera versión soltaba al alumno en la granja. Para quien no ha programado nunca, eso es no saber qué hacer. Ahora se empieza por lecciones guiadas, y la granja libre se abre tras el capítulo de bucles.

## 7. Identidad salmantina y NEO rana (2026-12-29)

Sustituye a la decisión 5. NEO deja de ser un dron que flota: no se veía en qué casilla estaba y se parecía al original. Detalles en `DISENO.md`.

## 8. Modelos con Meshy (2026-12-29)

Ocho modelos, 192 créditos. Los originales no se suben al repositorio; Meshy los borra a los pocos días, así que lo que cuenta es `public/modelos/`. Antes de publicar conviene revisar la licencia del plan con el que se generaron.

## 9. Se descarta la identidad de rana y pizarra (2026-12-29)

Anula la 7. Era coherente, pero infantil para estudiantes de Ingeniería Informática: nadie la abriría en clase delante de sus compañeros. Se montaron cuatro alternativas (terminal, plano técnico, nocturna y telemetría) y se eligió la del robot cuadrúpedo, con dos cambios: escena clara, en el cielo, y ventanas flotantes.

## 10. Granja incremental en vez de curso (2026-12-29)

Anula la 6. Las lecciones cerradas desaparecen. Se aprende desbloqueando: cada parte de Python cuesta cosecha y trae su página de documentación. El riesgo es que alguien se atasque sin saber seguir; si pasa en las pruebas con alumnos, se añadirán encargos opcionales.

## 11. Distribución de ventanas de The Farmer Was Replaced (2026-12-29)

Se sigue su disposición (terreno a pantalla completa, código y ayuda en ventanas, árbol aparte) por decisión expresa. No se copian aspecto, textos, nombres, cultivos ni reglas. Antes de publicarlo fuera de la asignatura conviene que alguien revise el parecido.

## 12. Robot en tres piezas (2026-12-29)

Un modelo único no puede mover las patas. Se generan cuerpo, muslo y tibia por separado y el código los articula con cinemática inversa. Así camina a cualquier velocidad sin animaciones grabadas.

## 13. Interfaz de acero y escena con volumen (2026-12-29)

La primera versión clara tenía ventanas blancas redondeadas, acento azul y un terreno liso: parecía una plantilla. Ahora ventanas y terreno comparten material, las nubes y la tierra tienen volumen y el cultivo se aparta al paso del robot. A cambio, la tarjeta gráfica trabaja más; falta medirlo en portátiles sin gráfica dedicada.
