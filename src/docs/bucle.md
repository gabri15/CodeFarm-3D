# Bucle while

`while` repite un bloque mientras su condición sea verdadera. La comprueba antes de cada vuelta.

```python
while True:
    recolectar()
    sembrar(Trigo)
    mover(Este)
    esperar(1)
```

La línea del `while` termina en dos puntos y lo que se repite va sangrado un nivel, con Tab. La sangría no es decoración: es lo que le dice a Python dónde empieza y dónde acaba el bloque.

`True` es siempre verdadero, así que este bucle no termina. Aquí es lo normal: se detiene con ■.

## Salir antes

`break` abandona el bucle. `continue` salta a la vuelta siguiente.

## Por qué ese esperar

Sin él, una vuelta completa a tres celdas dura 9 ciclos y el trigo necesita 10. El robot llegaría antes de tiempo y arrancaría el cultivo verde. Quita la línea y mira qué pasa.

Este programa solo trabaja una fila. ¿Qué cambiarías para que recorra las tres?
