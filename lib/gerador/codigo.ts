/** main.py e src/visao.py */
import modelo from "./modelo.json" with { type: "json" };
import { comConstantes, constantesDe, type Constante } from "./opcoes.ts";
import { nomeDe, OBJETOS, type Cor, type Projeto } from "./projeto.ts";

/** Faixas em HSV. O vermelho fica nas duas pontas da escala de matiz, por isso são sempre duas. */
const HSV: Record<Cor, [string, string][]> = {
  vermelho: [["(0, 120, 70)", "(10, 255, 255)"], ["(170, 120, 70)", "(180, 255, 255)"]],
  verde: [["(40, 80, 50)", "(85, 255, 255)"]],
  azul: [["(95, 100, 50)", "(130, 255, 255)"]],
  amarelo: [["(20, 100, 100)", "(35, 255, 255)"]],
};

const recuar = (texto: string, n: number) => texto.replace(/^(?=.)/gm, " ".repeat(n));

export const gerarVisao = (p: Projeto) => comConstantes("visao", visaoPadrao(p), p);
export const gerarMain = (p: Projeto) => comConstantes("main", mainPadrao(p), p);

/** As constantes que o programa escolhido tem, com os valores padrão. */
export const constantes = (p: Projeto): Constante[] => [
  ...constantesDe("main", mainPadrao(p)),
  ...(p.visao === "nenhuma" ? [] : constantesDe("visao", visaoPadrao(p))),
];

function visaoPadrao(p: Projeto): string {
  const alvo = `@dataclass
class Alvo:
    x: float         # -1 (esquerda da imagem) a 1 (direita)
    y: float         # -1 (alto) a 1 (baixo)
    tamanho: float   # largura do alvo / largura da imagem, de 0 a 1`;
  const caixa = `

def _alvo(x, y, largura, altura, frame):
    """Converte uma caixa em pixels em um Alvo."""
    alto, largo = frame.shape[:2]
    return Alvo(2 * (x + largura / 2) / largo - 1, 2 * (y + altura / 2) / alto - 1, largura / largo)
`;
  const faixas = HSV[p.cor];
  const [f1, f2] = [faixas[0], faixas[1] ?? faixas[0]];
  const cores = `# Faixa de cor (${p.cor}) em HSV: matiz de 0 a 180, saturação e brilho de 0 a 255.
# Ajuste para a luz do seu ambiente.
FAIXA_1 = (${f1.join(", ")})
FAIXA_2 = (${f2.join(", ")})${faixas[1] ? "   # o vermelho ocupa as duas pontas da escala" : ""}`;

  if (p.visao === "cor") {
    return `"""Visão: acha o maior objeto da cor escolhida."""
from dataclasses import dataclass

import cv2

from roverlib import ProcessingImage

${cores}
AREA_MINIMA = 300   # pixels: menos que isso é ruído


${alvo}
${caixa}

def detectar(frame):
    """Devolve o alvo (ou None) e a imagem com as marcações."""
    mascara = ProcessingImage.color_segmentation(frame, *FAIXA_1, *FAIXA_2)
    contornos, _ = cv2.findContours(mascara, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    imagem = frame.copy()
    if not contornos:
        return None, imagem

    maior = max(contornos, key=cv2.contourArea)
    if cv2.contourArea(maior) < AREA_MINIMA:
        return None, imagem

    x, y, largura, altura = cv2.boundingRect(maior)
    cv2.rectangle(imagem, (x, y), (x + largura, y + altura), (0, 255, 0), 2)
    return _alvo(x, y, largura, altura, frame), imagem
`;
  }
  if (p.visao === "circulo") {
    return `"""Visão: acha um círculo da cor escolhida."""
from dataclasses import dataclass

import cv2

from roverlib import ProcessingImage, VisionModule

${cores}


${alvo}
${caixa}

def detectar(frame):
    """Devolve o alvo (ou None) e a imagem com as marcações."""
    mascara = ProcessingImage.color_segmentation(frame, *FAIXA_1, *FAIXA_2)
    circulo = VisionModule.circleCannyDetect(mascara)          # o contorno mais redondo
    if circulo is None:
        circulo, _ = VisionModule.houghCircleDetect(mascara)   # reserva: círculo incompleto
    imagem = frame.copy()
    if circulo is None:
        return None, imagem

    x, y, raio = circulo
    cv2.circle(imagem, (x, y), raio, (0, 255, 0), 2)
    return _alvo(x - raio, y - raio, 2 * raio, 2 * raio, frame), imagem
`;
  }
  if (p.visao === "linha") {
    return `"""Visão: acha uma linha branca na parte de baixo da imagem, logo à frente do Rover."""
from dataclasses import dataclass

import cv2

# Branco em HSV: qualquer matiz, pouca saturação, muito brilho. Ajuste para a luz do ambiente.
BRANCO_MINIMO = (0, 0, 200)
BRANCO_MAXIMO = (180, 25, 255)
FAIXA = 0.2          # fração de baixo da imagem que é analisada
AREA_MINIMA = 200    # pixels: menos que isso é ruído


${alvo}


def detectar(frame):
    """Devolve o alvo (ou None) e a imagem com as marcações."""
    altura, largura = frame.shape[:2]
    topo = int(altura * (1 - FAIXA))
    hsv = cv2.cvtColor(frame[topo:], cv2.COLOR_BGR2HSV)
    m = cv2.moments(cv2.inRange(hsv, BRANCO_MINIMO, BRANCO_MAXIMO), binaryImage=True)

    imagem = frame.copy()
    cv2.line(imagem, (0, topo), (largura, topo), (255, 0, 0), 1)
    if m["m00"] < AREA_MINIMA:
        return None, imagem

    x, y = m["m10"] / m["m00"], topo + m["m01"] / m["m00"]
    cv2.circle(imagem, (int(x), int(y)), 6, (0, 255, 0), -1)
    return Alvo(2 * x / largura - 1, 2 * y / altura - 1, 0), imagem
`;
  }
  return `"""Visão: acha objetos com a rede neural YOLOv8n."""
from dataclasses import dataclass

import cv2
from ultralytics import YOLO

OBJETO = "${p.objeto}"   # ${nomeDe(OBJETOS, p.objeto)}. Outros nomes: print(MODELO.names)
CONFIANCA = 0.5

MODELO = YOLO("yolov8n.pt")   # baixado da internet na primeira vez
CLASSE = next(numero for numero, nome in MODELO.names.items() if nome == OBJETO)


${alvo}
${caixa}

def detectar(frame):
    """Devolve o maior objeto encontrado (ou None) e a imagem com as marcações."""
    resultado = MODELO.predict(frame, conf=CONFIANCA, classes=[CLASSE], verbose=False)[0]
    imagem = frame.copy()
    caixas = [[int(v) for v in caixa.xyxy[0].tolist()] for caixa in resultado.boxes]
    if not caixas:
        return None, imagem

    x1, y1, x2, y2 = max(caixas, key=lambda c: (c[2] - c[0]) * (c[3] - c[1]))
    cv2.rectangle(imagem, (x1, y1), (x2, y2), (0, 255, 0), 2)
    return _alvo(x1, y1, x2 - x1, y2 - y1, frame), imagem
`;
}

function vazio(p: Projeto): string {
  const abre = p.componentes.length > 0;
  return `"""
Projeto vazio: confere a instalação e diz olá. Escreva o seu programa em main().

Execute com:   rover run
"""
${abre ? "from pathlib import Path\n\n" : ""}import roverlib
${abre ? `from roverlib import Rover

CONFIG = Path(__file__).parent / "config.yaml"
` : ""}

def main():
    print("Olá, mundo!")
    print(f"RoverLib {roverlib.__version__} instalada.")
${abre ? `
    with Rover.from_config(CONFIG) as rover:
        print(rover)   # os componentes encontrados
` : ""}

if __name__ == "__main__":
    main()
`;
}

function mainPadrao(p: Projeto): string {
  if (p.programa === "demo") return modelo["main.py"];
  if (p.programa === "vazio") return vazio(p);
  const tem = (c: Projeto["componentes"][number]) => p.componentes.includes(c);
  const visao = p.visao !== "nenhuma";

  if (p.programa === "quadrado") {
    return `"""
Percorre um quadrado, medindo cada giro com o giroscópio.

Execute com:   rover run
"""
import time
from pathlib import Path

from roverlib import Rover

CONFIG = Path(__file__).parent / "config.yaml"

VELOCIDADE = 50
TEMPO_LADO = 1.5       # segundos andando em cada lado
VELOCIDADE_GIRO = 40
LIMITE_GIRO = 10       # segundos: desiste do giro se o giroscópio não responder
FOLGA = 5              # graus: para um pouco antes, porque o Rover ainda desliza


def girar(rover, graus):
    """Gira para a direita até o giroscópio marcar o ângulo pedido."""
    rover.imu.reset_yaw()
    fim = time.monotonic() + LIMITE_GIRO
    rover.move.turn_right(VELOCIDADE_GIRO)
    while rover.imu.get_yaw() < graus - FOLGA and time.monotonic() < fim:
        time.sleep(0.01)
    rover.move.stop()
    time.sleep(0.3)    # espera o Rover parar de vez
    print(f"Girou {rover.imu.get_yaw():.0f} graus")


def main():
    # O Rover precisa estar parado ao iniciar: o giroscópio é calibrado por cerca de 1 s
    with Rover.from_config(CONFIG) as rover:
        for lado in range(4):
            print(f"Lado {lado + 1}")
            rover.move.forward(VELOCIDADE, duration=TEMPO_LADO)
            girar(rover, 90)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Encerrando...")
`;
  }

  if (p.programa === "sensores") {
    const leituras = [
      tem("lidar") && `distancia = rover.lidar.get_distance()
leituras.append("distância: sem leitura" if distancia is None else f"distância: {distancia:.0f} cm")`,
      tem("imu") && `leituras.append(f"giro: {rover.imu.get_yaw():.0f} graus")`,
    ].filter(Boolean).join("\n");
    return `"""
Mostra as leituras dos sensores no terminal.

Execute com:   rover run
"""
import time
from pathlib import Path

from roverlib import Rover

CONFIG = Path(__file__).parent / "config.yaml"

INTERVALO = 0.2   # segundos entre leituras


def main():
    with Rover.from_config(CONFIG) as rover:
        print("Ctrl+C para encerrar.")
        while True:
            leituras = []
${recuar(leituras, 12)}
            print(" | ".join(leituras), flush=True)
            time.sleep(INTERVALO)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Encerrando...")
`;
  }

  // ---------- programas com laço de percepção e ação ----------
  const seguir = p.programa === "seguir";
  const linha = p.visao === "linha";
  const lidar = tem("lidar") && (seguir || p.programa === "desviar");

  const constantes: string[] = [];
  if (seguir) {
    constantes.push(`VELOCIDADE = 35       # 0 a 100`, `GANHO_GIRO = ${linha ? 70 : 40}       # quanto maior, mais forte a correção para o lado do alvo`);
    if (!linha) constantes.push(`TAMANHO_PERTO = 0.25  # para quando o alvo ocupa esta fração da largura da imagem`);
  }
  if (p.programa === "desviar") constantes.push(`VELOCIDADE = 40       # 0 a 100`, `TEMPO_GIRO = 0.4      # segundos girando ao encontrar um obstáculo`);
  if (lidar) constantes.push(`DISTANCIA_LIMITE = ${p.programa === "desviar" ? 35 : 20}  # cm`);
  if (p.programa === "camera_segue") constantes.push(`GANHO_PAN = 20        # velocidade do servo horizontal`, `GANHO_TILT = 3        # graus por quadro do servo vertical`, `ZONA_MORTA = 0.1      # não corrige erros menores que isto`);
  if (linha && tem("pan_tilt")) constantes.push(`INCLINACAO = 65       # graus: câmera olhando para o chão`);

  let acao = "";
  if (p.programa === "mostrar") {
    acao = `estado = "sem alvo" if alvo is None else f"alvo em x={alvo.x:+.2f}"`;
  } else if (p.programa === "camera_segue") {
    acao = `if alvo is None:
    rover.pan_tilt.stop_pan()
    estado = "sem alvo"
else:
    rover.pan_tilt.pan(GANHO_PAN * alvo.x if abs(alvo.x) > ZONA_MORTA else 0)
    if abs(alvo.y) > ZONA_MORTA:
        rover.pan_tilt.tilt_to(rover.pan_tilt.tilt_angle - GANHO_TILT * alvo.y)
    estado = "acompanhando"`;
  } else if (p.programa === "desviar") {
    acao = `distancia = rover.lidar.get_distance()
if distancia is None:              # sem leitura confiável: fica parado
    rover.move.stop()
    estado = "sem leitura do Lidar"
elif distancia <= DISTANCIA_LIMITE:
    estado = "desviando"
    rover.move.turn_left(VELOCIDADE, duration=TEMPO_GIRO)
else:
    estado = "livre"
    rover.move.forward(VELOCIDADE)`;
  } else {
    const ramos: string[] = [];
    if (lidar) ramos.push(`if distancia is None or distancia <= DISTANCIA_LIMITE:   # sem leitura, também para
    rover.move.stop()
    estado = "parado pelo Lidar"`);
    ramos.push(`${lidar ? "elif" : "if"} alvo is None:
    rover.move.stop()
    estado = "sem alvo"`);
    if (!linha) ramos.push(`elif alvo.tamanho >= TAMANHO_PERTO:
    rover.move.stop()
    estado = "cheguei"`);
    ramos.push(`else:
    correcao = GANHO_GIRO * alvo.x        # alvo à direita: a roda esquerda acelera
    rover.move.move(speed_right=VELOCIDADE - correcao, speed_left=VELOCIDADE + correcao)
    estado = "seguindo"`);
    acao = (lidar ? "distancia = rover.lidar.get_distance()\n" : "") + ramos.join("\n");
  }

  const janela = visao && p.janela;
  const mostrar = janela
    ? `cv2.putText(imagem, estado, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 200, 0), 2)
cv2.imshow("Rover", imagem)
if cv2.waitKey(1) & 0xFF == ord("q"):
    break`
    : `if estado != anterior:
    print(estado, flush=True)
    anterior = estado${visao ? "" : "\ntime.sleep(0.05)"}`;
  const semFrame = seguir || p.programa === "desviar" ? "rover.move.stop()\n    " : p.programa === "camera_segue" ? "rover.pan_tilt.stop_pan()\n    " : "";
  const perceber = visao
    ? `frame = rover.camera.get_frame()
if frame is None:
    ${semFrame}continue
${/\balvo\b/.test(acao) ? "alvo" : "_"}, ${janela ? "imagem" : "_"} = detectar(frame)\n\n`
    : "";
  const laco = perceber + acao + "\n\n" + mostrar;
  const titulo = {
    mostrar: "Mostra na imagem o alvo encontrado pela câmera.",
    seguir: linha ? "Segue uma linha branca no chão." : "Anda na direção do alvo encontrado pela câmera e para perto dele.",
    camera_segue: "Move a câmera para manter o alvo no centro da imagem.",
    desviar: "Anda para a frente e desvia dos obstáculos vistos pelo Lidar.",
  }[p.programa];

  return `"""
${titulo}

Execute com:   rover run
${janela ? 'Tecle "q" na janela da imagem para sair.' : "Ctrl+C para encerrar."}
"""
${visao ? "" : "import time\n"}from pathlib import Path

${janela ? "import cv2\n\n" : ""}from roverlib import Rover
${visao ? "\nfrom src.visao import detectar\n" : ""}
CONFIG = Path(__file__).parent / "config.yaml"
${constantes.length ? "\n" + constantes.join("\n") + "\n" : ""}

def main():
    with Rover.from_config(CONFIG) as rover:
${linha && tem("pan_tilt") ? "        rover.pan_tilt.tilt_to(INCLINACAO)\n" : ""}${janela ? "" : "        anterior = None\n"}        while True:
${recuar(laco, 12)}
${janela ? "\n    cv2.destroyAllWindows()\n" : ""}

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Encerrando...")
`;
}
