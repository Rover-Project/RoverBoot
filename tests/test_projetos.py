"""
Executa cada projeto gerado, com a câmera trocada por imagens sintéticas.

    npm run combinacoes && python -m pytest tests

Requer a RoverLib instalada. Os testes no simulador usam o RoverWeb em ../RoverWeb (ou ROVERWEB) e são pulados sem ele.
"""
import ast
import json
import os
import runpy
import sys
import time
import types
import zipfile
from pathlib import Path

import cv2
import numpy as np
import pytest
import yaml

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ / ".combinacoes"
if not (SAIDA / "projetos.json").exists():
    pytest.exit("Rode antes: npm run combinacoes", returncode=2)
PROJETOS = json.loads((SAIDA / "projetos.json").read_text(encoding="utf-8"))
SECOES = {"motores": "motors", "camera": "camera", "lidar": "lidar", "imu": "imu", "pan_tilt": "pan_tilt"}
BGR = {"vermelho": (30, 30, 200), "verde": (40, 180, 40), "azul": (200, 90, 20), "amarelo": (30, 210, 230)}


def imagem(projeto, x):
    """Bola da cor escolhida (ou linha branca) na posição x, de 0 a 1."""
    largura, altura = map(int, projeto["resolucao"].split("x"))
    img = np.full((altura, largura, 3), 90, np.uint8)
    if projeto["visao"] == "linha":
        cv2.line(img, (int(x * largura), altura), (int(x * largura), altura // 2), (255, 255, 255), 30)
    else:
        cv2.circle(img, (int(x * largura), altura // 2), 40, BGR[projeto["cor"]], -1)
    return img


class Fim(KeyboardInterrupt):
    pass


@pytest.fixture
def executar(monkeypatch):
    """Roda o main.py e devolve os comandos (direita, esquerda) enviados às rodas."""
    def _executar(nome, x=0.8):
        projeto, pasta = PROJETOS[nome], SAIDA / nome
        comandos, quadros, esperas = [], [0], [0]

        class Camera:
            def get_frame(self):
                quadros[0] += 1
                if quadros[0] > 6:
                    raise Fim
                return None if quadros[0] == 1 else imagem(projeto, x)   # a primeira captura falha

            def cleanup(self):
                pass

        def dormir(_):
            esperas[0] += 1
            if esperas[0] > 200:
                raise Fim

        caixa = types.SimpleNamespace(xyxy=np.array([[x * 640 - 40, 200, x * 640 + 40, 280]]))
        yolo = types.SimpleNamespace(names={0: projeto["objeto"]}, predict=lambda *a, **k: [types.SimpleNamespace(boxes=[caixa])])
        monkeypatch.setitem(sys.modules, "ultralytics", types.SimpleNamespace(YOLO=lambda _: yolo))
        import roverlib.modules.movement.robot as robot
        import roverlib.plugins.camera.factory as factory
        from roverlib.plugins.imu.virtual import VirtualImu
        monkeypatch.setattr(factory, "open_camera", lambda **k: Camera())
        monkeypatch.setattr(VirtualImu, "get_yaw", lambda self: 90.0)
        mover = robot.Robot.move
        monkeypatch.setattr(robot.Robot, "move", lambda self, speed_right, speed_left, duration=None: (
            comandos.append((speed_right, speed_left)), mover(self, speed_right, speed_left, duration))[1])
        monkeypatch.setattr(time, "sleep", dormir)
        monkeypatch.setattr(cv2, "imshow", lambda *a: None)
        monkeypatch.setattr(cv2, "destroyAllWindows", lambda: None)
        monkeypatch.setattr(cv2, "waitKey", lambda *_: ord("q") if quadros[0] >= 5 else -1)
        monkeypatch.setenv("ROVER_SIMULATE", "1")
        monkeypatch.chdir(pasta)
        monkeypatch.syspath_prepend(str(pasta))
        for m in [m for m in sys.modules if m == "src" or m.startswith("src.")]:
            del sys.modules[m]
        runpy.run_path(str(pasta / "main.py"), run_name="__main__")
        return comandos
    return _executar


@pytest.mark.parametrize("nome", PROJETOS)
def test_arquivos(nome):
    pasta, projeto = SAIDA / nome, PROJETOS[nome]
    for arquivo in pasta.rglob("*.py"):
        ast.parse(arquivo.read_text(encoding="utf-8"), filename=str(arquivo))
    config = yaml.safe_load((pasta / "config.yaml").read_text(encoding="utf-8")) or {}
    assert set(config) == {SECOES[c] for c in projeto["componentes"]}
    if "motors" in config:
        assert (config["motors"]["right"], config["motors"]["left"]) == (projeto["direito"], projeto["esquerdo"])
    if "camera" in config:
        assert f"{config['camera']['width']}x{config['camera']['height']}" == projeto["resolucao"]


@pytest.mark.parametrize("nome", PROJETOS)
def test_executa(nome, executar, capsys):
    executar(nome)
    saida = capsys.readouterr().out
    assert "ficará indisponível" not in saida, saida


@pytest.mark.parametrize("nome", [n for n, p in PROJETOS.items() if p["programa"] == "seguir"])
def test_vira_para_o_lado_do_alvo(nome, executar):
    direita = executar(nome, x=0.8)
    assert direita and all(d < e for d, e in direita)      # alvo à direita: a roda esquerda é mais rápida
    esquerda = executar(nome, x=0.2)
    assert esquerda and all(d > e for d, e in esquerda)


def test_zip():
    with zipfile.ZipFile(SAIDA / "amostra.zip") as z:
        assert z.testzip() is None
        nomes = z.namelist()
        raiz = nomes[0].split("/")[0]
        assert all(n.startswith(raiz + "/") for n in nomes)
        for n in nomes:
            assert z.read(n) == (SAIDA / n).read_bytes()


# ---------- no simulador ----------

SIMULADOR = Path(os.environ.get("ROVERWEB", RAIZ.parent / "RoverWeb")) / "simulador"


def achar(visao, programa):
    return next(n for n, p in PROJETOS.items()
                if (p["visao"], p["programa"], "pan_tilt" in p["componentes"], p["janela"]) == (visao, programa, True, False if visao != "nenhuma" else True))


@pytest.mark.skipif(not SIMULADOR.is_dir(), reason="RoverWeb não encontrado")
@pytest.mark.parametrize("visao, programa, cenario, segundos, confere", [
    ("cor", "seguir", "6_bola_movel", 25, "perto"),
    ("circulo", "seguir", "6_bola_movel", 25, "perto"),
    ("linha", "seguir", "4_pista_linha", 8, "linha"),
    ("nenhuma", "desviar", "2_sala", 18, "desvia"),
    ("nenhuma", "quadrado", "1_vazio", 30, "quadrado"),
])
def test_no_simulador(visao, programa, cenario, segundos, confere):
    sys.path.insert(0, str(SIMULADOR))
    from rover_sim.servidor import Simulador
    sim = Simulador(SAIDA / achar(visao, programa), cenario)
    try:
        for o in list(sim.mundo.objetos.values() if isinstance(sim.mundo.objetos, dict) else sim.mundo.objetos):
            if o["tipo"] == "bola":                        # parada e da cor do projeto
                b, g, r = BGR[PROJETOS[achar(visao, programa)]["cor"]]
                sim.mundo.alterar(o["id"], {"movel": False, "cor": f"#{r:02x}{g:02x}{b:02x}"})
        inicio = (sim.mundo.x, sim.mundo.y)
        sim.executar("main.py")
        fim, percurso, anterior = time.monotonic() + segundos, 0, inicio
        while time.monotonic() < fim and sim.programa.rodando:
            time.sleep(0.05)
            agora = (sim.mundo.x, sim.mundo.y)
            percurso += float(np.hypot(agora[0] - anterior[0], agora[1] - anterior[1]))
            anterior = agora
            if confere == "perto" and any("cheguei" in x or "parado pelo" in x for _, _, x in sim.programa.terminal.desde(0)):
                break
        saida = "".join(t for _, tipo, t in sim.programa.terminal.desde(0))
        assert "Traceback" not in saida, saida
        if confere == "perto":
            assert percurso > 0.5 and ("cheguei" in saida or "parado pelo Lidar" in saida), (percurso, saida)
        elif confere == "linha":
            assert percurso > 0.4 and saida.split("\n")[-2] == "seguindo", (percurso, saida)
        elif confere == "desvia":
            assert "desviando\n" in saida and "livre" in saida.split("desviando")[-1], (percurso, saida)   # desvia e volta a andar
        else:
            assert not sim.programa.rodando, saida
            giros = [float(l.split()[1]) for l in saida.split("\n") if l.startswith("Girou")]
            assert len(giros) == 4 and all(80 <= g <= 100 for g in giros), giros
            assert np.hypot(anterior[0] - inicio[0], anterior[1] - inicio[1]) < 0.25, anterior
    finally:
        sim.encerrar()
