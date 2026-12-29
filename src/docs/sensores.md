# Sensores

Leen el estado del robot y de la celda. Ninguno consume ciclos.

| Función | Devuelve |
|---|---|
| `pos_x()` `pos_y()` | Columna y fila, desde 0 |
| `tamano()` | Celdas por lado |
| `cultivo()` | Qué hay sembrado, o `None` |
| `edad()` | Ciclos desde la siembra, o `None` |

Con la posición ya se puede recorrer el terreno entero. Como los bordes están conectados, al volver a la columna 0 basta con subir una fila.

```python
while True:
    if puede_recolectar():
        recolectar()
    if cultivo() == None:
        sembrar(Trigo)
    mover(Este)
    if pos_x() == 0:
        mover(Norte)
```

La segunda comprobación ahorra un ciclo en cada celda ocupada. En un terreno de 3 × 3 apenas se nota; en uno de 10 × 10 es la diferencia entre un programa bueno y uno mediocre.

No escribas `3` donde puedas escribir `tamano()`: el terreno crece.
