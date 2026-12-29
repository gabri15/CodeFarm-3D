"""Prepara para la web los modelos bajados de Meshy: corrige cuerpo y patas, reduce las texturas y las pasa a JPEG.

Uso, desde la raíz: python arte/aligerar.py arte/meshy/perro   (necesita Pillow y numpy)
Lee las carpetas 3d-*/model.glb de esa ruta y escribe en public/modelos/.
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

LADO = {"cuerpo": 2048}  # el resto, 1024
SALIDA = Path("public/modelos")

# Meshy saca las patas demasiado finas. Medio grosor que queremos a cada altura (0 arriba,
# 1 abajo), a lo largo y a lo ancho del robot, en unidades del modelo.
GROSOR = {
    "muslo": {"en": [0.12, 0.3, 0.5, 0.7, 0.85, 0.94], "x": [0.14, 0.125, 0.105, 0.086, 0.078, 0.08], "z": [0.092, 0.085, 0.08, 0.072, 0.066, 0.07]},
    "tibia": {"en": [0.07, 0.2, 0.35, 0.55, 0.75, 0.87, 0.95], "x": [0.092, 0.09, 0.08, 0.066, 0.054, 0.054, 0.08], "z": [0.09, 0.07, 0.06, 0.052, 0.046, 0.05, 0.08]},
}
# El pie de goma también se alarga, para que siga siendo redondo.
ESTIRA = {"tibia": ([0, 0.9, 1], [0, 0.845, 1])}


def simetrizar(p, n, uv, tri):
    """Meshy hizo un hombro más largo que el otro y dejó sin motores la parte de atrás.
    Se conserva la mitad buena (z < 0), se estrecha su motor, se copia atrás y se refleja todo."""
    tri = tri[p[tri][:, :, 2].min(1) < 0]  # las que cruzan el centro se recortan justo ahí
    p[:, 2] = np.minimum(p[:, 2], 0)
    p[:, 0] = np.where(p[:, 0] < -0.72, -0.72 + (p[:, 0] + 0.72) * 0.3, p[:, 0])  # el falso motor central, casi plano

    # Motor delantero: un cilindro con eje en x, de radio 0,14, centrado en (y, z) = (0,16, -0,31).
    zona = (p[:, 0] > 0.42) & (p[:, 1] > -0.02) & (p[:, 1] < 0.34)
    peso = np.clip((-p[:, 2] - 0.2) / 0.05, 0, 1) * zona
    p[:, 1] += peso * (p[:, 1] - 0.16) * -0.14
    p[:, 2] += peso * ((p[:, 2] + 0.31) * -0.14 + 0.045)

    motor = tri[((peso > 0.5) & (p[:, 0] > 0.465))[tri].all(1)]
    usados, motor = np.unique(motor, return_inverse=True)
    motor = motor.reshape(-1, 3) + len(p)
    atras = p[usados] - [1.27, 0, -0.012]
    p, n, uv, tri = np.vstack([p, atras]), np.vstack([n, n[usados]]), np.vstack([uv, uv[usados]]), np.vstack([tri, motor])

    espejo = [1, 1, -1]
    return np.vstack([p, p * espejo]), np.vstack([n, n * espejo]), np.vstack([uv, uv]), np.vstack([tri, tri[:, ::-1] + len(p)])


def redondear(p):
    """Deja en un disco limpio la cabeza del muslo, que venía con un bulto a un lado."""
    dx, dy = p[:, 0] + 0.028, p[:, 1] - 0.353
    r = np.hypot(dx, dy)
    fuera = (r > 0.12) & (dy > -0.075)
    k = np.where(fuera, 0.12 / np.maximum(r, 1e-6), 1)
    p[:, 0], p[:, 1] = dx * k - 0.028, dy * k + 0.353


def engrosar(nombre, puntos, normales):
    """Separa cada punto del eje de la pata, que sale de la media de su franja de altura."""
    alto, bajo = puntos[:, 1].max(), puntos[:, 1].min()
    t = (alto - puntos[:, 1]) / (alto - bajo)
    franjas = np.linspace(0, 1, 41)
    donde = np.clip(np.digitize(t, franjas) - 1, 0, 39)
    medio = (franjas[1:] + franjas[:-1]) / 2
    g = GROSOR[nombre]
    for eje, quiero in ((0, g["x"]), (2, g["z"])):
        v = puntos[:, eje]
        con = [k for k in range(40) if (donde == k).any()]
        lo = np.array([v[donde == k].min() for k in con])
        hi = np.array([v[donde == k].max() for k in con])
        suave = lambda a: np.convolve(np.pad(a, 2, "edge"), np.ones(5) / 5, "valid")
        centro = np.interp(t, medio[con], suave((lo + hi) / 2))
        tengo = np.interp(g["en"], medio[con], suave((hi - lo) / 2))
        factor = np.interp(t, g["en"], np.array(quiero) / tengo)
        puntos[:, eje] = centro + (v - centro) * factor
        normales[:, eje] /= factor
    if nombre in ESTIRA:
        puntos[:, 1] = alto - np.interp(t, *ESTIRA[nombre]) * (alto - bajo)
    normales /= np.linalg.norm(normales, axis=1, keepdims=True)


SALIDA.mkdir(parents=True, exist_ok=True)

for carpeta in sorted(Path(sys.argv[1]).glob("3d-*/")):
    nombre = carpeta.name[3:]
    datos = (carpeta / "model.glb").read_bytes()
    largo = struct.unpack("<I", datos[12:16])[0]
    gltf = json.loads(datos[20 : 20 + largo])
    binario = datos[20 + largo + 8 :]

    trazo = gltf["meshes"][0]["primitives"][0]
    TIPOS = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}

    def tabla(k, ancho):
        a = gltf["accessors"][k]
        ini = gltf["bufferViews"][a["bufferView"]].get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(binario, TIPOS[a["componentType"]], a["count"] * ancho, ini).reshape(-1, ancho).copy()

    atributos = trazo["attributes"]
    puntos, normales, uv = tabla(atributos["POSITION"], 3), tabla(atributos["NORMAL"], 3), tabla(atributos["TEXCOORD_0"], 2)
    caras = tabla(trazo["indices"], 1).reshape(-1, 3).astype(np.uint32)
    if nombre == "cuerpo":
        puntos, normales, uv, caras = simetrizar(puntos, normales, uv, caras)
    if nombre == "muslo":
        redondear(puntos)
    if nombre in GROSOR:
        engrosar(nombre, puntos, normales)
    # Cada tabla sustituye a su vista en el archivo.
    nuevas = {}
    for k, datos_k, tipo in ((atributos["POSITION"], puntos, np.float32), (atributos["NORMAL"], normales, np.float32), (atributos["TEXCOORD_0"], uv, np.float32), (trazo["indices"], caras, np.uint32)):
        a = gltf["accessors"][k]
        a.update(count=datos_k.size if tipo is np.uint32 else len(datos_k), byteOffset=0, componentType=5125 if tipo is np.uint32 else 5126)
        nuevas[a["bufferView"]] = datos_k.astype(tipo).tobytes()
        if k == atributos["POSITION"]:
            a["min"], a["max"] = puntos.min(0).astype(float).tolist(), puntos.max(0).astype(float).tolist()

    material = gltf["materials"][0]
    color = gltf["textures"][material["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]
    vistas = {im["bufferView"]: (i, im) for i, im in enumerate(gltf["images"])}
    trozos, desde = [], 0
    for i, vista in enumerate(gltf["bufferViews"]):
        ini = vista.get("byteOffset", 0)
        trozo = nuevas.get(i) or bytes(binario[ini : ini + vista["byteLength"]])
        if i in vistas:
            k, imagen = vistas[i]
            lado = LADO.get(nombre, 1024) // (1 if k == color else 2)
            memoria = io.BytesIO()
            Image.open(io.BytesIO(trozo)).convert("RGB").resize((lado, lado), Image.LANCZOS).save(memoria, "JPEG", quality=90)
            trozo = memoria.getvalue()
            imagen["mimeType"] = "image/jpeg"
        vista["byteOffset"], vista["byteLength"] = desde, len(trozo)
        trozo += b"\0" * (-len(trozo) % 4)
        trozos.append(trozo)
        desde += len(trozo)
    gltf["buffers"] = [{"byteLength": desde}]

    texto = json.dumps(gltf, separators=(",", ":")).encode()
    texto += b" " * (-len(texto) % 4)
    cuerpo = struct.pack("<II", len(texto), 0x4E4F534A) + texto + struct.pack("<II", desde, 0x004E4942) + b"".join(trozos)
    destino = SALIDA / f"{nombre}.glb"
    destino.write_bytes(struct.pack("<4sII", b"glTF", 2, 12 + len(cuerpo)) + cuerpo)
    print(destino, destino.stat().st_size // 1024, "KB")
