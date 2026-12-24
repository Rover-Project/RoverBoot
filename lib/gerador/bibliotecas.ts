/**
 * Bibliotecas que podem entrar no projeto, além da RoverLib (que já traz OpenCV, NumPy e Matplotlib).
 *
 * Antes de incluir outra, confira:
 * - ela tem pacote pronto (wheel) para aarch64: sem isso, a instalação no Rover falha ou compila por horas;
 * - ela não instala o opencv-python-headless (EasyOCR, Albumentations e RapidOCR instalam): ele fica por
 *   cima do OpenCV da RoverLib, e o cv2.imshow para de funcionar.
 * O workflow "Bibliotecas" instala e importa todas em uma máquina ARM.
 */

export type Biblioteca = {
  id: string;
  /** Nome no import, se for diferente do id */
  modulo?: string;
  nome: string;
  texto: string;
  /** Pacotes do pip, se forem diferentes do id */
  pip?: string[];
  /** Pacotes do sistema de que ela precisa */
  apt?: string[];
  /** Traz o PyTorch: download e uso de memória grandes */
  pesada?: boolean;
};

export const GRUPOS: { nome: string; itens: Biblioteca[] }[] = [
  {
    nome: "Visão e processamento de imagens",
    itens: [
      { id: "mediapipe", nome: "MediaPipe", texto: "Mãos, rosto, pose e gestos" },
      { id: "supervision", nome: "Supervision", texto: "Desenha, conta e rastreia detecções" },
      { id: "scikit-image", modulo: "skimage", nome: "scikit-image", texto: "Filtros, segmentação e medidas" },
      { id: "pillow", modulo: "PIL", nome: "Pillow", texto: "Abrir, editar e salvar imagens" },
      { id: "pyzbar", nome: "pyzbar", texto: "QR Code e código de barras", apt: ["libzbar0"] },
      { id: "pytesseract", nome: "Tesseract", texto: "Lê textos impressos, leve", apt: ["tesseract-ocr", "tesseract-ocr-por"] },
    ],
  },
  {
    nome: "Inteligência artificial",
    itens: [
      { id: "ultralytics", nome: "Ultralytics YOLO", texto: "Detecção, segmentação e pose, instalação grande", pesada: true },
      { id: "scikit-learn", modulo: "sklearn", nome: "scikit-learn", texto: "Classificação, regressão e agrupamento" },
      { id: "onnxruntime", nome: "ONNX Runtime", texto: "Executa redes prontas com pouca memória" },
      { id: "ai-edge-litert", modulo: "ai_edge_litert.interpreter", nome: "LiteRT", texto: "Executa modelos TensorFlow Lite" },
      { id: "torch", nome: "PyTorch", texto: "Criar e treinar redes neurais, instalação grande", pip: ["torch", "torchvision"], pesada: true },
      { id: "transformers", nome: "Transformers", texto: "Modelos do Hugging Face, instalação grande", pip: ["transformers", "torch", "torchvision"], pesada: true },
    ],
  },
  {
    nome: "Dados e ferramentas",
    itens: [
      { id: "scipy", nome: "SciPy", texto: "Filtros de sinais, otimização e geometria" },
      { id: "pandas", nome: "pandas", texto: "Tabelas e registros dos sensores" },
      { id: "simple-pid", modulo: "simple_pid", nome: "simple-pid", texto: "Controle PID para giros e velocidade" },
      { id: "flask", nome: "Flask", texto: "Página web para ver e controlar o Rover" },
      { id: "jupyterlab", nome: "JupyterLab", texto: "Notebooks" },
      { id: "pytest", nome: "pytest", texto: "Testes" },
    ],
  },
];

export const BIBLIOTECAS = GRUPOS.flatMap((g) => g.itens);
const escolhidas = (ids: string[]) => BIBLIOTECAS.filter((b) => ids.includes(b.id));

export const pacotesPip = (ids: string[]) => [...new Set(escolhidas(ids).flatMap((b) => b.pip ?? [b.id]))];
export const pacotesApt = (ids: string[]) => [...new Set(escolhidas(ids).flatMap((b) => b.apt ?? []))];
export const temPesada = (ids: string[]) => escolhidas(ids).some((b) => b.pesada);
