/** O que a pessoa escolhe na página, as regras entre os blocos e o link que guarda as escolhas. */
import { BIBLIOTECAS, pacotesApt, temPesada } from "./bibliotecas.ts";
import { lerValor, OPCOES, problemasDasOpcoes, valorDe, type Valor } from "./opcoes.ts";

export type Componente = "motores" | "camera" | "lidar" | "imu" | "pan_tilt";
export type Visao = "nenhuma" | "cor" | "circulo" | "linha" | "yolo";
export type Programa = "demo" | "quadrado" | "desviar" | "sensores" | "mostrar" | "seguir" | "camera_segue" | "vazio";
export type Alvo = "pc" | "simulador" | "raspberry";
export type Cor = "vermelho" | "verde" | "azul" | "amarelo";
export type Objeto = "person" | "bottle" | "cup" | "sports ball" | "cell phone";
export type Par = [number, number];

export type Projeto = {
  nome: string;
  alvo: Alvo;
  componentes: Componente[];
  visao: Visao;
  cor: Cor;
  objeto: Objeto;
  programa: Programa;
  janela: boolean;
  /** largura x altura */
  resolucao: string;
  direito: Par;
  esquerdo: Par;
  /** Bibliotecas extras, na ordem de BIBLIOTECAS */
  extras: string[];
  /** Só o que foi mudado nas configurações avançadas: opções do config.yaml e constantes ("main.VELOCIDADE"). */
  avancado: Record<string, Valor>;
};

export type Bloco<T extends string> = { id: T; nome: string; texto: string };

export const ALVOS: Bloco<Alvo>[] = [
  { id: "pc", nome: "Computador", texto: "Motores simulados e webcam" },
  { id: "simulador", nome: "Simulador", texto: "Rover virtual, com câmera e sensores" },
  { id: "raspberry", nome: "Rover", texto: "Raspberry Pi 5, com o hardware real" },
];
export const COMPONENTES: Bloco<Componente>[] = [
  { id: "motores", nome: "Motores", texto: "Ponte-H L298N" },
  { id: "camera", nome: "Câmera", texto: "Arducam IMX519 ou webcam" },
  { id: "lidar", nome: "Lidar", texto: "TF-Luna, distância à frente" },
  { id: "imu", nome: "Giroscópio", texto: "MPU6050, quanto o Rover girou" },
  { id: "pan_tilt", nome: "Pan-tilt", texto: "Servos que movem a câmera" },
];
export const VISOES: Bloco<Visao>[] = [
  { id: "nenhuma", nome: "Sem visão", texto: "O programa não processa imagens" },
  { id: "cor", nome: "Cor", texto: "Acha o maior objeto de uma cor" },
  { id: "circulo", nome: "Círculo", texto: "Acha bolas e tampas de uma cor" },
  { id: "linha", nome: "Linha branca", texto: "Mede o desvio de uma linha no chão" },
  { id: "yolo", nome: "Objetos (YOLO)", texto: "Rede neural YOLOv8n, instalação grande" },
];
export const PROGRAMAS: (Bloco<Programa> & { precisa: Componente[]; visao: "com" | "sem" | "tanto faz" })[] = [
  { id: "demo", nome: "Primeiros movimentos", texto: "Frente, giro e ré", precisa: ["motores"], visao: "sem" },
  { id: "quadrado", nome: "Quadrado com giroscópio", texto: "Quatro lados, com giros medidos", precisa: ["motores", "imu"], visao: "sem" },
  { id: "sensores", nome: "Ler os sensores", texto: "Mostra as leituras no terminal", precisa: [], visao: "sem" },
  { id: "desviar", nome: "Desviar de obstáculos", texto: "Anda e gira quando algo aparece à frente", precisa: ["motores", "lidar"], visao: "tanto faz" },
  { id: "mostrar", nome: "Mostrar a detecção", texto: "Marca o alvo na imagem, sem mover nada", precisa: ["camera"], visao: "com" },
  { id: "seguir", nome: "Seguir com as rodas", texto: "O Rover anda na direção do alvo", precisa: ["camera", "motores"], visao: "com" },
  { id: "camera_segue", nome: "Seguir com a câmera", texto: "Só o pan-tilt acompanha o alvo", precisa: ["camera", "pan_tilt"], visao: "com" },
  { id: "vazio", nome: "Projeto vazio", texto: "Olá, mundo, com a RoverLib instalada", precisa: [], visao: "sem" },
];
export const CORES: Bloco<Cor>[] = ["vermelho", "verde", "azul", "amarelo"].map((c) => ({ id: c as Cor, nome: c, texto: "" }));
export const OBJETOS: Bloco<Objeto>[] = [
  { id: "person", nome: "pessoa", texto: "" },
  { id: "bottle", nome: "garrafa", texto: "" },
  { id: "cup", nome: "copo", texto: "" },
  { id: "sports ball", nome: "bola", texto: "" },
  { id: "cell phone", nome: "celular", texto: "" },
];
export const RESOLUCOES = ["320x240", "640x480", "1280x720", "1920x1080"];

export const PADRAO: Projeto = {
  nome: "meu_rover",
  alvo: "pc",
  componentes: ["motores"],
  visao: "nenhuma",
  cor: "vermelho",
  objeto: "person",
  programa: "demo",
  janela: true,
  resolucao: "640x480",
  direito: [17, 26],
  esquerdo: [25, 16],
  extras: [],
  avancado: {},
};

export const programa = (id: Programa) => PROGRAMAS.find((p) => p.id === id)!;
export const nomeDe = <T extends string>(lista: Bloco<T>[], id: T) => lista.find((b) => b.id === id)!.nome;

/** O programa combina com a visão escolhida? */
export function combina(id: Programa, visao: Visao): boolean {
  const v = programa(id).visao;
  if (v !== "tanto faz" && (v === "com") !== (visao !== "nenhuma")) return false;
  return !(id === "camera_segue" && visao === "linha");
}

const juntar = (atuais: Componente[], novos: Componente[]) =>
  COMPONENTES.map((c) => c.id).filter((c) => atuais.includes(c) || novos.includes(c));

const visaoPrecisa = (v: Visao): Componente[] => (v === "nenhuma" ? [] : ["camera"]);

/** As constantes ajustadas valem só para o arquivo em que foram ajustadas. */
const semConstantes = (p: Projeto, arquivo: "main" | "visao"): Projeto["avancado"] =>
  Object.fromEntries(Object.entries(p.avancado).filter(([k]) => !k.startsWith(`${arquivo}.`)));

export function comVisao(p: Projeto, visao: Visao): Projeto {
  if (visao !== p.visao) p = { ...p, avancado: semConstantes(p, "visao") };
  const prog = combina(p.programa, visao) ? p.programa : visao === "nenhuma" ? programaSemVisao(p.componentes) : "mostrar";
  return comPrograma({ ...p, visao, componentes: juntar(p.componentes, visaoPrecisa(visao)) }, prog);
}

/** Escolher um programa liga os componentes de que ele precisa. */
export function comPrograma(p: Projeto, id: Programa): Projeto {
  if (id !== p.programa) p = { ...p, avancado: semConstantes(p, "main") };
  const precisa = [...programa(id).precisa];
  if (id === "sensores" && !p.componentes.includes("lidar") && !p.componentes.includes("imu")) precisa.push("lidar");
  return { ...p, programa: id, componentes: juntar(p.componentes, precisa) };
}

/** Alterna entre o projeto vazio e um com programa pronto. */
export function comVazio(p: Projeto, vazio: boolean): Projeto {
  if (vazio === (p.programa === "vazio")) return p;
  if (!vazio) return comPrograma(p, "demo");
  return { ...comPrograma(comVisao(p, "nenhuma"), "vazio"), componentes: [] };
}

function programaSemVisao(c: Componente[]): Programa {
  return c.includes("motores") ? "demo" : "sensores";
}

/** Desligar um componente troca o que dependia dele. */
export function alternarComponente(p: Projeto, c: Componente): Projeto {
  if (!p.componentes.includes(c)) return { ...p, componentes: juntar(p.componentes, [c]) };
  const novo = { ...p, componentes: p.componentes.filter((x) => x !== c) };
  if (c === "camera") novo.visao = "nenhuma";
  const falta = programa(novo.programa).precisa.some((x) => !novo.componentes.includes(x));
  const semSensor = novo.programa === "sensores" && !novo.componentes.some((x) => x === "lidar" || x === "imu");
  if (!falta && !semSensor && combina(novo.programa, novo.visao)) return novo;
  return comPrograma(novo, novo.visao !== "nenhuma" ? "mostrar" : programaSemVisao(novo.componentes));
}

/** Pinos que cada componente ocupa, além dos motores (numeração BCM). */
const OCUPADOS: { componentes: Componente[]; pinos: number[]; uso: string }[] = [
  { componentes: ["imu", "pan_tilt"], pinos: [2, 3], uso: "I²C, usado pelo giroscópio e pelo pan-tilt" },
  { componentes: ["lidar"], pinos: [14, 15], uso: "serial, usada pelo Lidar" },
];

export function problemas(p: Projeto): string[] {
  const lista: string[] = [];
  if (!/^[a-z][a-z0-9_-]{0,39}$/.test(p.nome))
    lista.push("O nome deve começar com uma letra e ter até 40 letras minúsculas sem acento, números, _ ou -.");
  if (p.componentes.includes("motores")) {
    const pinos = [...p.direito, ...p.esquerdo];
    if (pinos.some((n) => !Number.isInteger(n) || n < 2 || n > 27)) lista.push("Os pinos dos motores devem ficar entre 2 e 27.");
    else if (new Set(pinos).size < 4) lista.push("Cada entrada da ponte-H precisa de um pino diferente.");
    for (const o of OCUPADOS)
      for (const n of o.pinos)
        if (pinos.includes(n) && o.componentes.some((c) => p.componentes.includes(c))) lista.push(`O pino ${n} é da interface ${o.uso}.`);
  }
  if (p.componentes.includes("camera")) {
    const [l, a] = p.resolucao.split("x").map(Number);
    if (![l, a].every((n) => Number.isInteger(n) && n >= 64 && n <= 4656 && n % 2 === 0)) lista.push("O tamanho da imagem deve ter números pares, de 64 a 4656.");
  }
  for (const [k, v] of Object.entries(p.avancado)) {
    if (!/^(main|visao)\./.test(k)) continue;
    if (!Number.isFinite(v) || Number(v) < 0) lista.push(`${k.split(".")[1]}: use um número a partir de 0.`);
  }
  return [...lista, ...problemasDasOpcoes(p)];
}

export function avisos(p: Projeto): string[] {
  const lista: string[] = [];
  if (p.visao === "yolo" || temPesada(p.extras)) lista.push("O PyTorch vem junto: a instalação baixa alguns gigabytes e pode demorar.");
  if (p.alvo !== "raspberry" && pacotesApt(p.extras).length)
    lista.push("Há bibliotecas que dependem de programas do sistema: veja como instalá-los no README.md.");
  if (p.visao === "yolo" && p.alvo === "simulador") lista.push("O YOLO não reconhece os objetos desenhados pelo simulador.");
  if ((p.visao === "cor" || p.visao === "circulo") && p.cor !== "vermelho" && p.alvo === "simulador")
    lista.push("Nos cenários prontos a bola é vermelha: clique nela, na página do simulador, para mudar a cor.");
  if (p.visao === "yolo" && p.alvo === "raspberry") lista.push("Sem acelerador, o YOLO roda a poucos quadros por segundo na Raspberry Pi.");
  if (p.visao === "linha" && !p.componentes.includes("pan_tilt")) lista.push("Para ver a linha, a câmera precisa estar inclinada para o chão.");
  if (p.alvo === "pc" && p.componentes.some((c) => c === "lidar" || c === "imu"))
    lista.push("No computador, o Lidar e o giroscópio dão sempre a mesma leitura. No simulador, eles reagem ao mundo.");
  if (p.componentes.includes("camera")) {
    const imagem = ["camera.brightness", "camera.contrast", "camera.saturation", "camera._foco"].some((k) => k in p.avancado);
    if (imagem && p.alvo === "pc") lista.push("Brilho, contraste, saturação e foco não mudam a webcam: valem na câmera da Raspberry Pi.");
    const [l, a] = p.resolucao.split("x").map(Number);
    if (p.visao !== "nenhuma" && l * a > 1280 * 720) lista.push("Imagens grandes deixam a visão computacional mais lenta.");
  }
  if (p.alvo === "raspberry" && p.componentes.some((c) => valorDe(p, `${{ motores: "motors", camera: "", lidar: "lidar", imu: "imu", pan_tilt: "pan_tilt" }[c]}.simulate`) === "true"))
    lista.push("Há componentes configurados para sempre simular: no Rover, eles não vão funcionar de verdade.");
  if (p.alvo === "raspberry" && p.janela && p.visao !== "nenhuma") lista.push("A janela de imagem precisa de um monitor ou de acesso remoto à área de trabalho.");
  return lista;
}

// ---------- link com as escolhas ----------

export function paraLink(p: Projeto): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p) as [keyof Projeto, unknown][]) {
    if (k === "avancado") continue;
    const texto = String(v);
    if (texto !== String(PADRAO[k])) q.set(k, texto);
  }
  for (const [k, v] of Object.entries(p.avancado)) if (typeof v !== "number" || Number.isFinite(v)) q.set(k, String(v));
  return q.toString();
}

/** Lê o link, ignorando valores desconhecidos. */
export function doLink(busca: string): Projeto {
  const q = new URLSearchParams(busca);
  const um = <T extends string>(chave: string, validos: readonly T[], padrao: T): T => {
    const v = q.get(chave) as T;
    return validos.includes(v) ? v : padrao;
  };
  const varios = <T extends string>(chave: string, validos: readonly T[], padrao: T[]): T[] =>
    q.has(chave) ? validos.filter((v) => q.get(chave)!.split(",").includes(v)) : padrao;
  const par = (chave: string, padrao: Par): Par => {
    const n = (q.get(chave) ?? "").split(",").map((x) => (x.trim() ? Number(x) : NaN));
    return n.length === 2 && n.every(Number.isInteger) ? [n[0], n[1]] : padrao;
  };
  const avancado: Projeto["avancado"] = {};
  for (const o of OPCOES) {
    const v = q.has(o.id) ? lerValor(o, q.get(o.id)!) : undefined;
    if (v !== undefined && String(v) !== String(o.padrao)) avancado[o.id] = v;
  }
  for (const [k, v] of q) if (/^(main|visao)\.[A-Z][A-Z_0-9]*$/.test(k) && v.trim() && Number.isFinite(Number(v))) avancado[k] = Number(v);
  const ids = <T extends string>(l: Bloco<T>[]) => l.map((b) => b.id);
  const visao = um("visao", ids(VISOES), PADRAO.visao);
  const componentes = juntar(varios("componentes", ids(COMPONENTES), PADRAO.componentes), visaoPrecisa(visao));
  const pedido = um("programa", ids(PROGRAMAS), PADRAO.programa);
  const p: Projeto = {
    nome: (q.get("nome") ?? PADRAO.nome).slice(0, 60),
    alvo: um("alvo", ids(ALVOS), PADRAO.alvo),
    componentes,
    visao,
    cor: um("cor", ids(CORES), PADRAO.cor),
    objeto: um("objeto", ids(OBJETOS), PADRAO.objeto),
    programa: pedido,
    janela: q.get("janela") !== "false",
    resolucao: /^\d{1,5}x\d{1,5}$/.test(q.get("resolucao") ?? "") ? q.get("resolucao")! : PADRAO.resolucao,
    direito: par("direito", PADRAO.direito),
    esquerdo: par("esquerdo", PADRAO.esquerdo),
    extras: varios("extras", BIBLIOTECAS.map((b) => b.id), PADRAO.extras),
    avancado,
  };
  return comPrograma(p, combina(pedido, visao) ? pedido : visao === "nenhuma" ? programaSemVisao(componentes) : "mostrar");
}
