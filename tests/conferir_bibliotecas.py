"""Importa cada biblioteca recebida e confere se o OpenCV da RoverLib continua inteiro. Usado pelo workflow Bibliotecas."""
import importlib
import sys

falhas = []
for nome in sys.argv[1:]:
    try:
        modulo = importlib.import_module(nome)
        print(f"ok     {nome} {getattr(modulo, '__version__', '')}", flush=True)
    except Exception as erro:   # mostra todas as falhas de uma vez
        falhas.append(nome)
        print(f"FALHA  {nome}: {type(erro).__name__}: {erro}", flush=True)

import cv2
import numpy as np
import pytesseract
from pyzbar import pyzbar

import roverlib

print("RoverLib", roverlib.__version__, "| OpenCV", cv2.__version__, "| NumPy", np.__version__)
janelas = next(l.split(":", 1)[1].strip() for l in cv2.getBuildInformation().splitlines() if l.strip().startswith("GUI:"))
print("Janelas do OpenCV:", janelas)
assert janelas != "NONE", "alguma biblioteca instalou o OpenCV sem janelas"

# O que a página diz que o OpenCV lê
for tipo in ("DICT_4X4_50", "DICT_APRILTAG_36h11"):
    dicionario = cv2.aruco.getPredefinedDictionary(getattr(cv2.aruco, tipo))
    marca = cv2.copyMakeBorder(cv2.aruco.generateImageMarker(dicionario, 7, 200), 50, 50, 50, 50, cv2.BORDER_CONSTANT, value=255)
    _, ids, _ = cv2.aruco.ArucoDetector(dicionario).detectMarkers(marca)
    assert ids is not None and ids.ravel().tolist() == [7], tipo
qr = cv2.resize(cv2.QRCodeEncoder.create().encode("rover"), None, fx=8, fy=8, interpolation=cv2.INTER_NEAREST)
qr = cv2.copyMakeBorder(qr, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=255)
assert cv2.QRCodeDetector().detectAndDecode(qr)[0] == "rover"

# As que dependem de programas do sistema
assert pyzbar.decode(qr)[0].data == b"rover"
texto = np.full((120, 500), 255, np.uint8)
cv2.putText(texto, "ROVER", (30, 85), cv2.FONT_HERSHEY_SIMPLEX, 2.5, 0, 6)
assert "ROVER" in pytesseract.image_to_string(texto, lang="por")
assert not falhas, f"não importaram: {', '.join(falhas)}"
