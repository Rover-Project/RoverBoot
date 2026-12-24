/** Configurações avançadas: uma tabela só, usada pela página, pelo config.yaml, pela validação e pelo link. */
import type { Componente, Projeto } from "./projeto.ts";

export type Valor = number | string | boolean | [number, number];
export type Opcao = {
  /** Caminho no config.yaml, sem o que começa com "_": isso só o gerador usa. */
  id: string;
  grupo: Componente;
  nome: string;
  ajuda?: string;
  /** Comentário no config.yaml, se o template ainda não tiver a linha */
  nota?: string;
  /** null: opcional, sem valor até a pessoa preencher */
  padrao: Valor | null;
  tipo: "numero" | "escolha" | "sim" | "texto" | "par";
  min?: number;
  max?: number;
  passo?: number;
  opcoes?: [string, string][];
  rotulos?: [string, string];
  visivel?: (p: Projeto) => boolean;
};

const SIMULAR: [string, string][] = [["auto", "Automático"], ["true", "Sempre simular"], ["false", "Exigir o hardware"]];
const simular = (secao: string, grupo: Componente, nome: string): Opcao =>
  ({ id: `${secao}.simulate`, grupo, nome, padrao: "auto", tipo: "escolha", opcoes: SIMULAR, nota: "auto | true | false", ajuda: "Automático: simula se não houver hardware" });

export const temFoco = (p: Projeto) => ["imx519", "imx708"].includes(String(valorDe(p, "camera._tipo")));
const naPi = (p: Projeto) => valorDe(p, "camera._tipo") !== "webcam";

export const OPCOES: Opcao[] = [
  { id: "motors.calibration.right", grupo: "motores", nome: "Calibração do lado direito", padrao: 1, tipo: "numero", min: 0.5, max: 1.5, passo: 0.01, ajuda: "Multiplica a velocidade: 0.95 se este lado for mais rápido" },
  { id: "motors.calibration.left", grupo: "motores", nome: "Calibração do lado esquerdo", padrao: 1, tipo: "numero", min: 0.5, max: 1.5, passo: 0.01 },
  { id: "motors.pwm_frequency", grupo: "motores", nome: "Frequência do PWM (Hz)", padrao: 1000, tipo: "numero", min: 50, max: 20000, passo: 1 },
  { id: "motors.min_power", grupo: "motores", nome: "Potência mínima (%)", padrao: 0, tipo: "numero", min: 0, max: 99, passo: 1, ajuda: "Menor PWM que faz as rodas girarem" },
  { id: "motors.command_timeout", grupo: "motores", nome: "Parada de segurança (s)", padrao: null, tipo: "numero", min: 0.1, max: 60, passo: 0.1, ajuda: "Para se o programa ficar esse tempo sem enviar comandos. Vazio: o programa escolhido decide" },
  { id: "motors.max_speed", grupo: "motores", nome: "Velocidade máxima (m/s)", padrao: null, tipo: "numero", min: 0.01, max: 5, passo: 0.01, ajuda: "Medida com potência 100, para usar set_velocity" },
  { id: "motors.track_width", grupo: "motores", nome: "Distância entre as rodas (m)", padrao: null, tipo: "numero", min: 0.05, max: 1, passo: 0.005, ajuda: "Para usar set_velocity" },
  simular("motors", "motores", "Simulação dos motores"),

  { id: "camera._tipo", grupo: "camera", nome: "Tipo de câmera", padrao: "imx519", tipo: "escolha", opcoes: [["imx519", "Arducam IMX519"], ["imx708", "Camera Module 3"], ["imx219", "Camera Module 2"], ["imx477", "HQ Camera"], ["webcam", "Webcam USB"]], ajuda: "No computador, é sempre a webcam" },
  { id: "camera._porta", grupo: "camera", nome: "Conector da câmera", padrao: "cam1", tipo: "escolha", opcoes: [["cam1", "CAM1"], ["cam0", "CAM0"]], visivel: (p) => valorDe(p, "camera._tipo") === "imx519", ajuda: "Usado pelo instalador na Raspberry Pi" },
  { id: "camera.index", grupo: "camera", nome: "Número da câmera", padrao: 0, tipo: "numero", min: 0, max: 9, passo: 1, nota: "qual câmera usar", ajuda: "Se houver mais de uma" },
  { id: "camera.fps", grupo: "camera", nome: "Quadros por segundo", padrao: 30, tipo: "numero", min: 1, max: 120, passo: 1 },
  { id: "camera._foco", grupo: "camera", nome: "Foco", padrao: "continuous", tipo: "escolha", opcoes: [["continuous", "Contínuo"], ["fixo", "Fixo em uma distância"], ["manual", "Parado, controlado no código"]], visivel: temFoco },
  { id: "camera._distancia_foco", grupo: "camera", nome: "Distância do foco (cm)", padrao: 50, tipo: "numero", min: 7, max: 1000, passo: 1, visivel: (p) => temFoco(p) && valorDe(p, "camera._foco") === "fixo", ajuda: "Vira dioptrias no config.yaml" },
  { id: "camera.brightness", grupo: "camera", nome: "Brilho", padrao: 0, tipo: "numero", min: -1, max: 1, passo: 0.05, visivel: naPi, nota: "-1 a 1", ajuda: "De -1 a 1. Mudanças de 0.1 já aparecem bem" },
  { id: "camera.contrast", grupo: "camera", nome: "Contraste", padrao: 1, tipo: "numero", min: 0, max: 32, passo: 0.1, visivel: naPi, nota: "1 = original", ajuda: "1 mantém a imagem original" },
  { id: "camera.saturation", grupo: "camera", nome: "Saturação", padrao: 1, tipo: "numero", min: 0, max: 32, passo: 0.1, visivel: naPi, nota: "0 = preto e branco, 1 = original", ajuda: "0 é preto e branco; 1 mantém as cores" },
  { id: "camera.format", grupo: "camera", nome: "Ordem das cores", padrao: "bgr", tipo: "escolha", opcoes: [["bgr", "BGR (OpenCV)"], ["rgb", "RGB"], ["gray", "Tons de cinza"], ["hsv", "HSV"]], visivel: (p) => p.visao === "nenhuma", nota: "bgr, rgb, gray ou hsv", ajuda: "Fica em BGR quando há visão computacional" },
  { id: "camera.vertical_flip", grupo: "camera", nome: "Inverter na vertical", padrao: false, tipo: "sim", visivel: naPi, ajuda: "Câmera de cabeça para baixo: ligue os dois" },
  { id: "camera.horizontal_flip", grupo: "camera", nome: "Inverter na horizontal", padrao: false, tipo: "sim", visivel: naPi },

  { id: "lidar.port", grupo: "lidar", nome: "Porta serial", padrao: "/dev/ttyAMA0", tipo: "texto" },
  { id: "lidar.baudrate", grupo: "lidar", nome: "Velocidade da serial", padrao: "115200", tipo: "escolha", opcoes: ["9600", "19200", "38400", "57600", "115200", "230400", "460800", "921600"].map((v) => [v, v]), ajuda: "O TF-Luna sai de fábrica em 115200" },
  simular("lidar", "lidar", "Simulação do Lidar"),
  { id: "lidar.simulated_distance", grupo: "lidar", nome: "Distância simulada (cm)", padrao: 200, tipo: "numero", min: 1, max: 800, passo: 1, ajuda: "Leitura no computador, sem o sensor" },

  { id: "imu.address", grupo: "imu", nome: "Endereço I²C", padrao: "0x68", tipo: "escolha", opcoes: [["0x68", "0x68"], ["0x69", "0x69 (AD0 em 3,3 V)"]] },
  { id: "imu.bus", grupo: "imu", nome: "Barramento I²C", padrao: 1, tipo: "numero", min: 0, max: 20, passo: 1 },
  { id: "imu.gyro_range", grupo: "imu", nome: "Maior giro medido", padrao: "500", tipo: "escolha", opcoes: ["250", "500", "1000", "2000"].map((v) => [v, `${v} graus/s`]) },
  { id: "imu.axis", grupo: "imu", nome: "Eixo na vertical", padrao: "z", tipo: "escolha", opcoes: [["x", "X"], ["y", "Y"], ["z", "Z (placa deitada)"]] },
  { id: "imu.invert", grupo: "imu", nome: "Placa de cabeça para baixo", padrao: false, tipo: "sim" },
  simular("imu", "imu", "Simulação do giroscópio"),

  { id: "pan_tilt.address", grupo: "pan_tilt", nome: "Endereço I²C do PCA9685", padrao: "0x40", tipo: "escolha", opcoes: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [`0x4${n}`, `0x4${n}`]) },
  simular("pan_tilt", "pan_tilt", "Simulação dos servos"),
  { id: "pan_tilt.pan.channel", grupo: "pan_tilt", nome: "Pan: canal", padrao: 0, tipo: "numero", min: 0, max: 15, passo: 1 },
  { id: "pan_tilt.pan.trim", grupo: "pan_tilt", nome: "Pan: ajuste de parada", padrao: 0, tipo: "numero", min: -1, max: 1, passo: 0.01, ajuda: "Se a câmera girar quando deveria estar parada" },
  { id: "pan_tilt.pan.invert", grupo: "pan_tilt", nome: "Pan: inverter o sentido", padrao: true, tipo: "sim", ajuda: "Ligado no Rover" },
  { id: "pan_tilt.pan.min", grupo: "pan_tilt", nome: "Pan: limite à esquerda (graus)", padrao: -50, tipo: "numero", min: -180, max: 0, passo: 1, ajuda: "Não force o cabo flat" },
  { id: "pan_tilt.pan.max", grupo: "pan_tilt", nome: "Pan: limite à direita (graus)", padrao: 50, tipo: "numero", min: 0, max: 180, passo: 1 },
  { id: "pan_tilt.pan.degrees_per_second", grupo: "pan_tilt", nome: "Pan: graus por segundo", padrao: [125, 100], tipo: "par", rotulos: ["direita", "esquerda"], min: 1, max: 1000, ajuda: "Direita e esquerda, medidos na velocidade de calibração" },
  { id: "pan_tilt.pan.calibration_speed", grupo: "pan_tilt", nome: "Pan: velocidade de calibração", padrao: 20, tipo: "numero", min: 1, max: 100, passo: 1 },
  { id: "pan_tilt.pan.pulse", grupo: "pan_tilt", nome: "Pan: pulso (µs)", padrao: [500, 2500], tipo: "par", rotulos: ["mínimo", "máximo"], min: 100, max: 3000 },
  { id: "pan_tilt.tilt.channel", grupo: "pan_tilt", nome: "Tilt: canal", padrao: 1, tipo: "numero", min: 0, max: 15, passo: 1 },
  { id: "pan_tilt.tilt.min", grupo: "pan_tilt", nome: "Tilt: ângulo mínimo", padrao: 45, tipo: "numero", min: 0, max: 180, passo: 1 },
  { id: "pan_tilt.tilt.max", grupo: "pan_tilt", nome: "Tilt: ângulo máximo", padrao: 135, tipo: "numero", min: 0, max: 180, passo: 1 },
  { id: "pan_tilt.tilt.center", grupo: "pan_tilt", nome: "Tilt: ângulo central", padrao: 90, tipo: "numero", min: 0, max: 180, passo: 1 },
  { id: "pan_tilt.tilt.invert", grupo: "pan_tilt", nome: "Tilt: inverter o sentido", padrao: false, tipo: "sim" },
  { id: "pan_tilt.tilt.hold", grupo: "pan_tilt", nome: "Tilt: segurar ao encerrar", padrao: true, tipo: "sim", nota: "ao encerrar, segura a câmera no centro", ajuda: "Desligado, a câmera cai quando o programa termina" },
  { id: "pan_tilt.tilt.pulse", grupo: "pan_tilt", nome: "Tilt: pulso (µs)", padrao: [500, 2500], tipo: "par", rotulos: ["mínimo", "máximo"], min: 100, max: 3000 },
];

const POR_ID = new Map(OPCOES.map((o) => [o.id, o]));

export function valorDe(p: Projeto, id: string): Valor | null {
  return p.avancado[id] ?? POR_ID.get(id)?.padrao ?? null;
}

/** As opções que valem para as escolhas atuais. */
export const opcoesDe = (p: Projeto) => OPCOES.filter((o) => p.componentes.includes(o.grupo) && (o.visivel?.(p) ?? true));

/** Muda uma opção. Voltar ao padrão (ou `null`) apaga a escolha. */
export function comOpcao(p: Projeto, id: string, valor: Valor | null, padrao: Valor | null = POR_ID.get(id)?.padrao ?? null): Projeto {
  const avancado = { ...p.avancado };
  if (valor === null || String(valor) === String(padrao)) delete avancado[id];
  else avancado[id] = valor;
  return { ...p, avancado };
}

export function problemasDasOpcoes(p: Projeto): string[] {
  const lista: string[] = [];
  for (const o of opcoesDe(p)) {
    const v = p.avancado[o.id];
    if (v === undefined) continue;
    const numeros = o.tipo === "par" ? (v as [number, number]) : o.tipo === "numero" ? [v as number] : [];
    const inteiro = o.tipo === "par" || o.passo === 1;
    if (numeros.some((n) => !Number.isFinite(n) || n < o.min! || n > o.max! || (inteiro && !Number.isInteger(n))))
      lista.push(`${o.nome}: use um número ${inteiro ? "inteiro " : ""}de ${o.min} a ${o.max}.`);
    if (o.id.endsWith(".pulse") && numeros[0] >= numeros[1]) lista.push(`${o.nome}: o mínimo deve ser menor que o máximo.`);
  }
  if (p.componentes.includes("lidar") && !/^(\/dev\/[\w./-]+|COM\d+)$/.test(String(valorDe(p, "lidar.port"))))
    lista.push("Porta serial: use algo como /dev/ttyAMA0.");
  if (p.componentes.includes("pan_tilt")) {
    if (valorDe(p, "pan_tilt.pan.channel") === valorDe(p, "pan_tilt.tilt.channel")) lista.push("Pan e tilt precisam de canais diferentes.");
    const [min, centro, max] = ["min", "center", "max"].map((k) => Number(valorDe(p, `pan_tilt.tilt.${k}`)));
    if (min > centro || centro > max) lista.push("Tilt: o ângulo central deve ficar entre o mínimo e o máximo.");
  }
  return lista;
}

/** Lê uma opção do link. Devolve undefined se o texto não servir. */
export function lerValor(o: Opcao, texto: string): Valor | undefined {
  if (o.tipo === "sim") return texto === "true" ? true : texto === "false" ? false : undefined;
  if (o.tipo === "escolha") return o.opcoes!.some(([v]) => v === texto) ? texto : undefined;
  if (o.tipo === "texto") return texto.slice(0, 80);
  const n = texto.split(",").map((x) => (x.trim() ? Number(x) : NaN));
  if (n.length !== (o.tipo === "par" ? 2 : 1) || !n.every(Number.isFinite)) return undefined;
  return o.tipo === "par" ? [n[0], n[1]] : n[0];
}

// ---------- constantes do programa gerado ----------

export type Constante = { id: string; nome: string; ajuda: string; padrao: number; max?: number };
const LINHA = /^([A-Z][A-Z_0-9]*) = (\d+(?:\.\d+)?)([ \t]*)(#.*)?$/gm;
/** Limites do que não pode passar de certo valor. As outras constantes só não podem ser negativas. */
const MAXIMO: Record<string, number> = { VELOCIDADE: 100, VELOCIDADE_GIRO: 100, GANHO_PAN: 100, INCLINACAO: 180, FAIXA: 1, CONFIANCA: 1, TAMANHO_PERTO: 1, ZONA_MORTA: 1 };

/** Lê as constantes numéricas de um arquivo gerado (VELOCIDADE = 35  # 0 a 100). */
export function constantesDe(arquivo: "main" | "visao", texto: string): Constante[] {
  return [...texto.matchAll(LINHA)].map((m) => ({ id: `${arquivo}.${m[1]}`, nome: m[1], ajuda: (m[4] ?? "").replace(/^#\s*/, ""), padrao: Number(m[2]), max: MAXIMO[m[1]] }));
}

/** Troca os valores que a pessoa mudou, mantendo os comentários alinhados. */
export function comConstantes(arquivo: "main" | "visao", texto: string, p: Projeto): string {
  return texto.replace(LINHA, (linha, nome: string, valor: string, espaco: string, nota: string | undefined) => {
    const novo = p.avancado[`${arquivo}.${nome}`];
    if (novo === undefined) return linha;
    return nota ? `${nome} = ${`${novo}`.padEnd(valor.length + espaco.length - 1)} ${nota}` : `${nome} = ${novo}`;
  });
}
