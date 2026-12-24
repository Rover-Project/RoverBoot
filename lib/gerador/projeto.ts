/** O que a pessoa escolhe na página, as regras entre os blocos e o link que guarda as escolhas. */

export type Componente = "motores" | "camera" | "lidar" | "imu" | "pan_tilt";
export type Visao = "nenhuma" | "cor" | "circulo" | "linha" | "yolo";
export type Programa = "demo" | "quadrado" | "desviar" | "sensores" | "mostrar" | "seguir" | "camera_segue";
export type Alvo = "pc" | "simulador" | "raspberry";
export type Cor = "vermelho" | "verde" | "azul" | "amarelo";
export type Objeto = "person" | "bottle" | "cup" | "sports ball" | "cell phone";
export type Extra = "mediapipe" | "scikit-learn" | "jupyterlab" | "pytest";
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
  resolucao: "320x240" | "640x480" | "1280x720";
  direito: Par;
  esquerdo: Par;
  extras: Extra[];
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
];
export const CORES: Bloco<Cor>[] = ["vermelho", "verde", "azul", "amarelo"].map((c) => ({ id: c as Cor, nome: c, texto: "" }));
export const OBJETOS: Bloco<Objeto>[] = [
  { id: "person", nome: "pessoa", texto: "" },
  { id: "bottle", nome: "garrafa", texto: "" },
  { id: "cup", nome: "copo", texto: "" },
  { id: "sports ball", nome: "bola", texto: "" },
  { id: "cell phone", nome: "celular", texto: "" },
];
export const EXTRAS: Bloco<Extra>[] = [
  { id: "mediapipe", nome: "MediaPipe", texto: "Mãos, rosto e gestos" },
  { id: "scikit-learn", nome: "scikit-learn", texto: "Aprendizado de máquina" },
  { id: "jupyterlab", nome: "JupyterLab", texto: "Notebooks" },
  { id: "pytest", nome: "pytest", texto: "Testes" },
];
export const RESOLUCOES: Projeto["resolucao"][] = ["320x240", "640x480", "1280x720"];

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

export function comVisao(p: Projeto, visao: Visao): Projeto {
  const prog = combina(p.programa, visao) ? p.programa : visao === "nenhuma" ? programaSemVisao(p.componentes) : "mostrar";
  return comPrograma({ ...p, visao, componentes: juntar(p.componentes, visaoPrecisa(visao)) }, prog);
}

/** Escolher um programa liga os componentes de que ele precisa. */
export function comPrograma(p: Projeto, id: Programa): Projeto {
  const precisa = [...programa(id).precisa];
  if (id === "sensores" && !p.componentes.includes("lidar") && !p.componentes.includes("imu")) precisa.push("lidar");
  return { ...p, programa: id, componentes: juntar(p.componentes, precisa) };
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
  return lista;
}

export function avisos(p: Projeto): string[] {
  const lista: string[] = [];
  if (p.visao === "yolo" && p.alvo === "simulador") lista.push("O YOLO não reconhece os objetos desenhados pelo simulador.");
  if ((p.visao === "cor" || p.visao === "circulo") && p.cor !== "vermelho" && p.alvo === "simulador")
    lista.push("Nos cenários prontos a bola é vermelha: clique nela, na página do simulador, para mudar a cor.");
  if (p.visao === "yolo" && p.alvo === "raspberry") lista.push("Sem acelerador, o YOLO roda a poucos quadros por segundo na Raspberry Pi.");
  if (p.visao === "linha" && !p.componentes.includes("pan_tilt")) lista.push("Para ver a linha, a câmera precisa estar inclinada para o chão.");
  if (p.alvo === "pc" && p.componentes.some((c) => c === "lidar" || c === "imu"))
    lista.push("No computador, o Lidar e o giroscópio dão sempre a mesma leitura. No simulador, eles reagem ao mundo.");
  if (p.alvo === "raspberry" && p.janela && p.visao !== "nenhuma") lista.push("A janela de imagem precisa de um monitor ou de acesso remoto à área de trabalho.");
  return lista;
}

// ---------- link com as escolhas ----------

export function paraLink(p: Projeto): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p) as [keyof Projeto, unknown][]) {
    const texto = String(v);
    if (texto !== String(PADRAO[k])) q.set(k, texto);
  }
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
    resolucao: um("resolucao", RESOLUCOES, PADRAO.resolucao),
    direito: par("direito", PADRAO.direito),
    esquerdo: par("esquerdo", PADRAO.esquerdo),
    extras: varios("extras", ids(EXTRAS), PADRAO.extras),
  };
  return comPrograma(p, combina(pedido, visao) ? pedido : visao === "nenhuma" ? programaSemVisao(componentes) : "mostrar");
}
