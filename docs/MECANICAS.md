# Mecánicas

Los números viven en `src/sim/arbol.ts` (costes) y `src/sim/granja.ts` (reglas). Aquí se explica la intención.

## El bucle

Programar → cosechar → desbloquear → programar mejor.

Nada viene regalado, ni siquiera los bucles. Primero se sufre la repetición a mano y luego se compra `while`: el concepto llega cuando ya hace falta. Lo que no está desbloqueado no se ejecuta, y el aviso dice qué nodo es y cuánto cuesta.

## Árbol

19 nodos en tres clases:

- **Python:** `while`, `if`, `print`, operadores, sensores, variables, `for`, `def`, listas, `import`, diccionarios y Python completo.
- **Cultivos:** rendimiento del trigo, frutal, maíz y azafrán, con niveles.
- **Granja:** velocidad, terreno y LiDAR.

Cada desbloqueo abre su página de documentación. `SINTAXIS` e `INTEGRADAS` dicen qué nodo pide cada construcción de Python. Las funciones integradas que no están en la lista (`eval`, `open`…) piden Python completo, para que no se pueda saltar el árbol.

## Cultivos

Cada uno esconde un problema distinto:

| Cultivo | Regla | Problema |
|---|---|---|
| Trigo | Se echa a perder si se tarda | Recorrer el terreno a tiempo |
| Frutal | Rinde más en suelo fértil, que sigue una regla propia de cada partida | Deducir un patrón |
| Maíz | Rinde más con vecinos maduros | Orden de recolección |
| Azafrán | Florece en un momento imprevisible y dura 12 ciclos | Planificación |

Con el LiDAR, `escanear()` devuelve posiciones maduras cercanas: el problema pasa a ser la ruta.

A partir de 9 × 9, recorrerlo todo tarda más de lo que aguanta el trigo. Es intencionado: hay que repartir el terreno.

## Ritmo

Simulado con programas sencillos y sin contar el tiempo de pensar y escribir: el bucle en segundos, las condiciones antes del minuto, las variables a los 5 minutos, las listas a los 12, el maíz a los 13 y Python completo hacia los 25. Con una persona aprendiendo será mucho más. Falta medirlo con gente real.

## Hitos

Once, en `src/hitos.ts`. Desbloquean acabados del robot, que son solo estética.

## Pendiente

- **Ranking.** Necesita servidor: cuentas, grupos y validación de marcas. La simulación ya es determinista, así que el servidor podrá repetir una entrega. Conviene puntuar varias cosas, como ciclos y líneas, y enseñar el reparto de la clase además del podio.
- **Pruebas con alumnos** que no hayan programado nunca.
- Más cultivos y nodos.

## Competir sin depender de la IA

No se puede impedir que un alumno use IA. Se puede hacer que le compense menos: suelo distinto en cada partida, misma semilla para todos solo en competición, retos en directo en clase e historial de escritura visible para el profesor (informando antes al alumno y revisando la protección de datos).
