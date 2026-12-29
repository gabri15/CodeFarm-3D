# Condicional

`if` ejecuta su bloque solo si la expresión es verdadera. `else` recoge el caso contrario y `elif` encadena más casos.

```python
while True:
    if puede_recolectar():
        recolectar()
    else:
        esperar(1)
    sembrar(Trigo)
    mover(Este)
```

`puede_recolectar()` es un sensor: devuelve `True` si el cultivo de la celda está maduro. Leer un sensor cuesta 0 ciclos; recolectar en falso cuesta uno y además destruye la planta. Comprobar siempre sale más barato.

`sembrar` queda fuera del `if` a propósito. Si estuviera dentro, una celda vacía no se sembraría nunca: no hay nada que recolectar en ella.

## not

Invierte una condición.

```python
while not puede_recolectar():
    esperar(1)
recolectar()
```

A esto se le llama espera activa: comprobar una y otra vez hasta que algo cambia. Funciona, pero mientras esperas no produces. Casi siempre hay algo mejor que hacer.
