# Trigo

| | |
|---|---|
| Coste | Ninguno |
| Madura | A los 10 ciclos |
| Se pasa | A los 250 ciclos |
| Cosecha | 1 + nivel de rendimiento |

Es el cultivo base y nunca deja de hacer falta: casi todo lo demás se paga con él.

Un cultivo pasado sigue ocupando la celda: `puede_recolectar()` devuelve `False` y `sembrar()` también. Hay que recolectarlo, aunque no dé nada, para dejarla libre. Con `edad()` puedes detectarlo.

Cada nivel de rendimiento suma una unidad por recolección.
