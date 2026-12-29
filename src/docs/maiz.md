# Maíz

| | |
|---|---|
| Coste | 1 de fruta |
| Madura | A los 25 ciclos |
| Se pasa | A los 400 ciclos |
| Cosecha | (1 + vecinos maduros de maíz) por nivel |

El maíz se poliniza con el viento. Al recolectar una planta cuentan las que tenga maduras al norte, sur, este y oeste, también a través del borde. El máximo es 5 por nivel.

Una planta aislada rinde 1. Un bloque compacto rinde mucho más, pero al recolectar vas quitando vecinos a las que quedan: la última del bloque ya no tiene ninguno.

## El problema

¿En qué orden se recolecta un bloque para obtener el máximo? No es evidente que recorrerlo por filas sea lo mejor. Prueba en papel con 3 × 3 antes de programarlo.
