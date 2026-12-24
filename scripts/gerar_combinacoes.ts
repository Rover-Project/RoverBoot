// Gera em disco um projeto para cada combinação válida de blocos, para os testes em Python.
// Uso: node scripts/gerar_combinacoes.ts pasta
import fs from "node:fs";
import path from "node:path";
import { gerarArquivos, gerarZip } from "../lib/gerador/gerar.ts";
import { BIBLIOTECAS } from "../lib/gerador/bibliotecas.ts";
import { constantes } from "../lib/gerador/codigo.ts";
import { comOpcao, OPCOES, opcoesDe, type Opcao, type Valor } from "../lib/gerador/opcoes.ts";
import { ALVOS, combina, comPrograma, comVazio, comVisao, CORES, doLink, PADRAO, paraLink, problemas, PROGRAMAS, VISOES, type Componente, type Projeto } from "../lib/gerador/projeto.ts";

const pasta = process.argv[2];
if (!pasta) throw new Error("Informe a pasta de saída.");
fs.mkdirSync(pasta, { recursive: true });

function gravar(p: Projeto) {
  for (const [f, texto] of Object.entries(gerarArquivos(p))) {
    const destino = path.join(pasta, p.nome, f);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, texto);
  }
}

const conjuntos: Componente[][] = [[], ["lidar"], ["motores", "camera", "lidar", "imu", "pan_tilt"]];
const lista: Record<string, Projeto> = {};
let n = 0;
for (const v of VISOES)
  for (const prog of PROGRAMAS.filter((x) => combina(x.id, v.id)))
    for (const janela of v.id === "nenhuma" ? [true] : [true, false])
      for (const componentes of conjuntos) {
        const base: Projeto = { ...PADRAO, componentes, janela, alvo: ALVOS[n % 3].id, cor: CORES[n % 4].id, extras: n % 5 ? [] : BIBLIOTECAS.map((e) => e.id) };
        const p = comPrograma(comVisao({ ...base, programa: prog.id }, v.id), prog.id);
        p.nome = `p${n++}_${v.id}_${prog.id}`;
        const chave = JSON.stringify({ ...p, nome: "", alvo: "", cor: "", extras: "" });
        if (Object.values(lista).some((o) => JSON.stringify({ ...o, nome: "", alvo: "", cor: "", extras: "" }) === chave)) continue;
        if (problemas(p).length) throw new Error(`${p.nome}: ${problemas(p)}`);
        // O link precisa reproduzir exatamente as escolhas
        const volta = doLink(paraLink(p));
        if (JSON.stringify(volta) !== JSON.stringify(p)) throw new Error(`${p.nome}: o link não reproduz o projeto\n${JSON.stringify(p)}\n${JSON.stringify(volta)}`);
        lista[p.nome] = p;
        gravar(p);
      }
fs.writeFileSync(path.join(pasta, "projetos.json"), JSON.stringify(lista));
const amostra = Object.values(lista).find((p) => p.visao === "cor" && p.programa === "seguir")!;
fs.writeFileSync(path.join(pasta, "amostra.zip"), gerarZip(amostra));

// Um projeto para cada opção avançada, com um valor diferente do padrão
const outro = (o: Opcao): Valor =>
  o.tipo === "sim" ? !o.padrao
  : o.tipo === "escolha" ? o.opcoes!.find(([v]) => v !== o.padrao && v !== "false")![0]
  : o.tipo === "texto" ? "/dev/ttyUSB0"
  : o.tipo === "par" ? [o.min! + 1, o.max! - 1]
  : o.id === "pan_tilt.pan.channel" ? 7 : o.id === "pan_tilt.tilt.max" ? 120 : o.id === "pan_tilt.tilt.min" ? 60 : o.id === "pan_tilt.tilt.center" ? 100
  : o.passo === 1 ? (o.padrao === o.max ? o.min! : o.max!) : Number(((o.min! + o.max!) / 2 + 0.25).toFixed(2));
const tudo: Projeto = comVazio(PADRAO, true);
tudo.componentes = ["motores", "camera", "lidar", "imu", "pan_tilt"];
const avancados: Record<string, { projeto: string; valor: Valor }> = {};
let anterior = tudo;
for (const [i, o] of OPCOES.entries()) {
  const base = o.id === "camera._distancia_foco" ? comOpcao(tudo, "camera._foco", "fixo") : tudo;
  if (!opcoesDe(base).includes(o)) throw new Error(`${o.id} não aparece na página`);
  const p = { ...comOpcao(base, o.id, outro(o)), nome: `a${i}`, alvo: "raspberry" as const };
  if (problemas(p).length) throw new Error(`${o.id}: ${problemas(p)}`);
  if (JSON.stringify(doLink(paraLink(p))) !== JSON.stringify(p)) throw new Error(`${o.id}: o link não reproduz a opção`);
  gravar(p);
  avancados[o.id] = { projeto: p.nome, valor: p.avancado[o.id] };
  anterior = comOpcao(anterior, o.id, outro(o));
}
// Todas juntas, e também só com os padrões
const juntas = { ...comOpcao(anterior, "camera._tipo", "imx708"), nome: "todas", alvo: "raspberry" as const };
if (problemas(juntas).length) throw new Error(`todas as opções juntas: ${problemas(juntas)}`);
gravar(juntas);
gravar({ ...tudo, nome: "nenhuma" });
fs.writeFileSync(path.join(pasta, "avancados.json"), JSON.stringify({ opcoes: avancados, padroes: Object.fromEntries(OPCOES.map((o) => [o.id, o.padrao])) }));

// As constantes de cada programa mudam no arquivo certo e só nele
let trocadas = 0;
for (const p of Object.values(lista))
  for (const c of constantes(p)) {
    const novo = comOpcao(p, c.id, 0.77, c.padrao);
    const [a, b] = [gerarArquivos(p), gerarArquivos(novo)];
    const arquivo = c.id.startsWith("main.") ? "main.py" : "src/visao.py";
    const mudou = Object.keys(a).filter((f) => f !== "README.md" && a[f] !== b[f]);
    if (String(mudou) !== arquivo || !b[arquivo].includes(`\n${c.nome} = 0.77`)) throw new Error(`${p.nome}: ${c.id} não foi aplicada (${mudou})`);
    if (JSON.stringify(doLink(paraLink(novo))) !== JSON.stringify(novo)) throw new Error(`${p.nome}: o link não reproduz ${c.id}`);
    trocadas++;
  }

// Cada biblioteca chega ao requirements.txt, e as que pedem programas do sistema, ao pacotes-apt.txt
for (const b of BIBLIOTECAS) {
  const a = gerarArquivos({ ...PADRAO, visao: "yolo", componentes: ["camera"], programa: "mostrar", alvo: "raspberry", extras: [b.id] });
  const linhas = a["requirements.txt"].trim().split("\n");
  const faltam = (b.pip ?? [b.id]).filter((x) => !linhas.includes(x));
  if (faltam.length || new Set(linhas).size !== linhas.length) throw new Error(`requirements.txt com ${b.id}: ${linhas}`);
  if ((a["pacotes-apt.txt"] ?? "") !== (b.apt ?? []).map((x) => `${x}\n`).join("")) throw new Error(`pacotes-apt.txt com ${b.id}`);
}

// Regras de pinos e links malformados
const conflito = (mudanca: Partial<Projeto>) => problemas({ ...PADRAO, ...mudanca }).length > 0;
const casos: [string, boolean][] = [
  ["link antigo com bibliotecas", String(doLink("?extras=mediapipe,scikit-learn,jupyterlab,nada").extras) === "mediapipe,scikit-learn,jupyterlab"],
  ["pino repetido", conflito({ direito: [17, 17] })],
  ["pino do I²C", conflito({ direito: [2, 26], componentes: ["motores", "imu"] })],
  ["pino da serial", conflito({ esquerdo: [14, 16], componentes: ["motores", "lidar"] })],
  ["pino 2 livre sem I²C", !conflito({ direito: [2, 26] })],
  ["brilho fora da faixa", conflito({ componentes: ["camera"], avancado: { "camera.brightness": 2 } })],
  ["campo vazio", conflito({ avancado: { "motors.pwm_frequency": NaN } })],
  ["centro do tilt fora dos limites", conflito({ componentes: ["pan_tilt"], avancado: { "pan_tilt.tilt.center": 170 } })],
  ["pan e tilt no mesmo canal", conflito({ componentes: ["pan_tilt"], avancado: { "pan_tilt.pan.channel": 1 } })],
  ["porta com comando", conflito({ componentes: ["lidar"], avancado: { "lidar.port": "/dev/x\ny: 1" } })],
  ["imagem ímpar", conflito({ componentes: ["camera"], resolucao: "641x480" })],
  ["opção de componente desligado não atrapalha", !conflito({ avancado: { "camera.brightness": 2 } })],
  ["link com opções inválidas", String(Object.keys(doLink("?camera._tipo=xyz&motors.pwm_frequency=abc&imu.invert=1&main.x=2&main.VELOCIDADE=60").avancado)) === "main.VELOCIDADE"],
  ["trocar de programa descarta as constantes dele", !("main.VELOCIDADE" in comPrograma({ ...PADRAO, programa: "desviar", avancado: { "main.VELOCIDADE": 9 } }, "demo").avancado)],
  ["nome com barra", conflito({ nome: "../x" })],
  ["link malformado", problemas(doLink("?visao=xyz&programa=seguir&direito=a,b&componentes=nada")).length === 0],
];
for (const [nome, ok] of casos) if (!ok) throw new Error(`Regra falhou: ${nome}`);
console.log(`${Object.keys(lista).length} projetos em ${pasta}; ${OPCOES.length} opções avançadas, ${trocadas} constantes e ${casos.length} regras conferidas`);
