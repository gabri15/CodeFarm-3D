# Consola

`print` escribe en la ventana de salida. Es la herramienta de depuración más antigua y la que más se usa.

```python
print("trigo:", cantidad(Trigo))
print("ciclo:", ciclo())
```

Admite varios argumentos separados por comas, de cualquier tipo. Las cadenas de texto van entre comillas. Con una `f` delante, lo que va entre llaves se sustituye por su valor:

```python
print(f"tengo {cantidad(Trigo)} de trigo")
```

## Medir

`ciclo()` devuelve los ciclos transcurridos. Si lo escribes al principio y al final de una vuelta, sabrás lo que cuesta. Antes de optimizar, mide: la intuición falla más de lo que parece.
