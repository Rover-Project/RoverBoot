/** Monta os arquivos do projeto e o .zip. Não depende do navegador: os testes usam o mesmo código. */
import { strToU8, zipSync } from "fflate";
import { pacotesApt, pacotesPip } from "./bibliotecas.ts";
import { gerarMain, gerarVisao } from "./codigo.ts";
import { gerarConfig } from "./config.ts";
import { valorDe } from "./opcoes.ts";
import modelo from "./modelo.json" with { type: "json" };
import { ALVOS, avisos, COMPONENTES, nomeDe, paraLink, problemas, programa, VISOES, type Projeto } from "./projeto.ts";

export const ROVERLIB = "https://github.com/Rover-Project/RoverLib";
const ROVERWEB = "https://github.com/Rover-Project/RoverWeb";

export type Arquivos = Record<string, string>;

function requisitos(p: Projeto): string {
  const pacotes = [`roverlib @ git+${ROVERLIB}.git`];
  if (p.visao === "yolo") pacotes.push("ultralytics");
  return [...new Set([...pacotes, ...pacotesPip(p.extras)])].join("\n") + "\n";
}

function cenario(p: Projeto): string {
  if (p.visao === "linha") return " --cenario 4_pista_linha";
  if (p.visao === "cor" || p.visao === "circulo") return " --cenario 6_bola_movel";
  return p.programa === "desviar" ? " --cenario 2_sala" : "";
}

/** Só a IMX519 precisa ser declarada no boot: as câmeras oficiais são detectadas, e a webcam é USB. */
function sensorNoBoot(p: Projeto): string {
  if (!p.componentes.includes("camera") || valorDe(p, "camera._tipo") !== "imx519") return "";
  return valorDe(p, "camera._porta") === "cam0" ? "imx519,cam0" : "imx519";
}

const instalar = (p: Projeto) => `bash instalar.sh${sensorNoBoot(p) && ` --camera ${sensorNoBoot(p)}`}`;

function leiame(p: Projeto, arquivos: string[]): string {
  const tipo = sensorNoBoot(p);
  const executar = {
    pc: `\`\`\`bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
rover run
\`\`\`

Os motores são simulados: os comandos aparecem no terminal.`,
    simulador: `\`\`\`bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
git clone ${ROVERWEB}.git ../RoverWeb
python ../RoverWeb/simulador .${cenario(p)}
\`\`\`

A página abre no navegador. Clique em **Executar** para rodar o \`main.py\`.`,
    raspberry: `Copie esta pasta para a Raspberry Pi e, dentro dela:

\`\`\`bash
${instalar(p)}
source .venv/bin/activate
${p.componentes.includes("motores") && p.programa !== "vazio" ? "ROVER_SIMULATE=1 rover run       # primeiro sem mover as rodas\n" : ""}rover run
\`\`\`

O \`instalar.sh\` pergunta antes de mudar a configuração da Raspberry Pi. Ele:

- instala com o \`apt\` a \`picamera2\`, o \`lgpio\`, o \`i2c-tools\`, o \`rpicam-apps\`, o \`git\`, o compilador e o \`venv\`;
- ativa o I²C e a serial${tipo ? " e configura a câmera" : ""}, e dá ao seu usuário acesso ao hardware;
- cria o \`.venv\` e instala nele a RoverLib e o resto do \`requirements.txt\`;
- confere cada parte no final. Se pedir para reiniciar, reinicie e rode \`bash instalar.sh --verificar\`.
${p.componentes.includes("camera") ? "" : "\nPara usar a Arducam IMX519 depois, rode `bash instalar.sh --camera imx519`.\n"}${p.componentes.includes("motores") ? "\nNa primeira vez, deixe as rodas no ar. Confira os pinos no `config.yaml`.\n" : ""}`.trimEnd(),
  }[p.alvo];
  const notas = avisos(p);
  const apt = pacotesApt(p.extras);
  const sistema = !apt.length || p.alvo === "raspberry" ? "" : `
As bibliotecas escolhidas também precisam destes programas do sistema:

- **Linux (Debian ou Ubuntu):** \`sudo apt install -y ${apt.join(" ")}\`
${apt.includes("tesseract-ocr") ? "- **Windows e macOS:** instale o [Tesseract](https://tesseract-ocr.github.io/tessdoc/Installation.html), com o idioma português.\n" : ""}${apt.includes("libzbar0") ? "- **macOS:** `brew install zbar`. No Windows, o pyzbar já traz o que precisa.\n" : ""}`;
  const link = paraLink(p);
  return `# ${p.nome}

Projeto para o Rover criado com o [RoverBoot](https://github.com/Rover-Project/RoverBoot), sobre a [RoverLib](${ROVERLIB}).

| Escolha | Valor |
|---|---|
| Programa | ${programa(p.programa).nome} |
| Visão | ${nomeDe(VISOES, p.visao)} |
| Componentes | ${p.componentes.map((c) => nomeDe(COMPONENTES, c)).join(", ") || "nenhum"} |
| Onde roda | ${nomeDe(ALVOS, p.alvo)} |

## Executar

${executar}
${sistema}
O mesmo código roda no computador, no simulador e no Rover.
${notas.length ? `\n## Atenção\n\n${notas.map((n) => `- ${n}`).join("\n")}\n` : ""}
## Arquivos

| Arquivo | Conteúdo |
|---|---|
${arquivos.filter((a) => !a.endsWith("__init__.py")).map((a) => `| \`${a}\` | ${descricao(a)} |`).join("\n")}

Os exemplos rodam na pasta do projeto, por exemplo \`python -m src.examples.${arquivos.includes("src/examples/quadrado.py") ? "quadrado" : arquivos.includes("src/examples/cor_vermelha.py") ? "cor_vermelha" : "parar_no_obstaculo"}\`.
${link ? `\nPara abrir estas escolhas de novo, acrescente ao endereço do RoverBoot: \`?${link}\`\n` : ""}`;
}

function descricao(arquivo: string): string {
  const fixos: Record<string, string> = {
    "main.py": "programa principal: comece por aqui",
    "config.yaml": "pinos, câmera e sensores",
    "requirements.txt": "dependências",
    "pacotes-apt.txt": "pacotes do sistema que o `instalar.sh` também instala",
    "instalar.sh": "instalação na Raspberry Pi",
    "src/visao.py": "detecção do alvo na imagem",
    "src/examples/quadrado.py": "exemplo: percorre um quadrado",
    "src/examples/cor_vermelha.py": "exemplo: destaca o vermelho na imagem",
    "src/examples/parar_no_obstaculo.py": "exemplo: para diante de um obstáculo",
  };
  return fixos[arquivo] ?? "";
}

export function gerarArquivos(p: Projeto): Arquivos {
  const erros = problemas(p);
  if (erros.length) throw new Error(erros.join(" "));
  const tem = (c: Projeto["componentes"][number]) => p.componentes.includes(c);
  const exemplos: [string, boolean][] = [
    ["src/examples/quadrado.py", tem("motores")],
    ["src/examples/cor_vermelha.py", tem("camera") && valorDe(p, "camera.format") === "bgr"],
    ["src/examples/parar_no_obstaculo.py", tem("lidar") && tem("motores")],
  ];
  const usados = p.programa === "vazio" ? [] : exemplos.filter(([, usar]) => usar).map(([f]) => f);

  const a: Arquivos = { "main.py": gerarMain(p), "config.yaml": gerarConfig(p), "requirements.txt": requisitos(p), "src/__init__.py": "" };
  if (p.alvo === "raspberry") {
    a["instalar.sh"] = modelo["instalar.sh"];
    const apt = pacotesApt(p.extras);
    if (apt.length) a["pacotes-apt.txt"] = apt.join("\n") + "\n";
  }
  if (p.visao !== "nenhuma") a["src/visao.py"] = gerarVisao(p);
  if (usados.length) a["src/examples/__init__.py"] = "";
  for (const f of usados) a[f] = modelo[f as keyof typeof modelo];
  const texto = leiame(p, Object.keys(a));
  a["README.md"] = usados.length ? texto : texto.replace(/\nOs exemplos rodam.*\n/, "");
  a[".gitignore"] = ".venv/\n__pycache__/\n*.pyc\n*.pt\n";
  return a;
}

/** O .zip, com tudo dentro de uma pasta com o nome do projeto. */
export function gerarZip(p: Projeto): Uint8Array<ArrayBuffer> {
  const dentro = Object.fromEntries(Object.entries(gerarArquivos(p)).map(([f, t]) => [`${p.nome}/${f}`, strToU8(t)]));
  return zipSync(dentro, { level: 6 }) as Uint8Array<ArrayBuffer>;
}
