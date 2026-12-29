# Frutal

| | |
|---|---|
| Coste | 2 de trigo |
| Madura | A los 40 ciclos |
| Se pasa | Nunca |
| Cosecha | 5 por nivel en suelo fértil, 1 por nivel en el resto |

`es_fertil()` indica si la celda es fértil. En el terreno se distingue porque la tierra es más oscura.

```python
while True:
    if puede_recolectar():
        recolectar()
    if es_fertil():
        sembrar(Frutal)
    else:
        sembrar(Trigo)
    mover(Este)
```

## La regla

El suelo fértil no está repartido al azar. Cumple una condición sobre la columna y la fila, con números distintos en cada granja. Si la deduces, puedes calcular dónde sembrar sin pasar por allí. La de un compañero no te sirve.
