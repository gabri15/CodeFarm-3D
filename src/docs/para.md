# Bucle for

`for` recorre una secuencia y en cada vuelta deja un elemento en la variable. `range(n)` genera los enteros de 0 a n - 1.

```python sensores
for fila in range(tamano()):
    for columna in range(tamano()):
        if puede_recolectar():
            recolectar()
        sembrar(Trigo)
        mover(Este)
    mover(Norte)
```

Usa `for` cuando sepas cuántas vueltas son y `while` cuando dependa de una condición. Si la variable no se usa, por convenio se llama `_`.

`range(a, b)` empieza en a y termina antes de b. Un tercer argumento indica el paso: `range(8, 0, -1)` cuenta hacia atrás.

## Bucles anidados

El de dentro se completa entero por cada vuelta del de fuera. En un terreno de lado n son n² vueltas: el coste crece con el cuadrado. Cada ciclo que quites del bucle interior se multiplica por todas las celdas.
