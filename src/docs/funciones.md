# Funciones

`def` crea una orden nueva. El bloque no se ejecuta al definirla, sino cada vez que se la llama.

```python sensores
def ir_a(x, y):
    while pos_x() != x:
        mover(Este)
    while pos_y() != y:
        mover(Norte)

ir_a(2, 1)
recolectar()
```

`x` e `y` son parámetros: toman el valor de los argumentos en cada llamada.

`return` termina la función y devuelve un valor.

```python
def distancia(a, b, lado):
    directa = abs(a - b)
    if directa > lado / 2:
        return lado - directa
    return directa
```

## Ámbito

Las variables creadas dentro de una función son locales: no existen fuera. Es una ventaja, porque así dos funciones no se pisan.

## Mejorar ir_a

La versión de arriba solo avanza hacia el este y el norte. Con los bordes conectados siempre llega, pero a veces da la vuelta larga. `distancia` te da la pista.
