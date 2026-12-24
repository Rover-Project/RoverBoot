// Gera em disco um projeto para cada combinação válida de blocos, para os testes em Python.
// Uso: node scripts/gerar_combinacoes.ts pasta
import fs from "node:fs";
import path from "node:path";
import { gerarArquivos, gerarZip } from "../lib/gerador/gerar.ts";
import { ALVOS, combina, comPrograma, comVisao, CORES, doLink, EXTRAS, PADRAO, paraLink, problemas, PROGRAMAS, VISOES, type Componente, type Projeto } from "../lib/gerador/projeto.ts";

const pasta = process.argv[2];
if (!pasta) throw new Error("Informe a pasta de saída.");
fs.mkdirSync(pasta, { recursive: true });

const conjuntos: Componente[][] = [[], ["lidar"], ["motores", "camera", "lidar", "imu", "pan_tilt"]];
const lista: Record<string, Projeto> = {};
let n = 0;
for (const v of VISOES)
  for (const prog of PROGRAMAS.filter((x) => combina(x.id, v.id)))
    for (const janela of v.id === "nenhuma" ? [true] : [true, false])
      for (const componentes of conjuntos) {
        const base: Projeto = { ...PADRAO, componentes, janela, alvo: ALVOS[n % 3].id, cor: CORES[n % 4].id, extras: n % 5 ? [] : EXTRAS.map((e) => e.id) };
        const p = comPrograma(comVisao({ ...base, programa: prog.id }, v.id), prog.id);
        p.nome = `p${n++}_${v.id}_${prog.id}`;
        const chave = JSON.stringify({ ...p, nome: "", alvo: "", cor: "", extras: "" });
        if (Object.values(lista).some((o) => JSON.stringify({ ...o, nome: "", alvo: "", cor: "", extras: "" }) === chave)) continue;
        if (problemas(p).length) throw new Error(`${p.nome}: ${problemas(p)}`);
        // O link precisa reproduzir exatamente as escolhas
        const volta = doLink(paraLink(p));
        if (JSON.stringify(volta) !== JSON.stringify(p)) throw new Error(`${p.nome}: o link não reproduz o projeto\n${JSON.stringify(p)}\n${JSON.stringify(volta)}`);
        lista[p.nome] = p;
        for (const [f, texto] of Object.entries(gerarArquivos(p))) {
          const destino = path.join(pasta, p.nome, f);
          fs.mkdirSync(path.dirname(destino), { recursive: true });
          fs.writeFileSync(destino, texto);
        }
      }
fs.writeFileSync(path.join(pasta, "projetos.json"), JSON.stringify(lista));
const amostra = Object.values(lista).find((p) => p.visao === "cor" && p.programa === "seguir")!;
fs.writeFileSync(path.join(pasta, "amostra.zip"), gerarZip(amostra));

// Regras de pinos e links malformados
const conflito = (mudanca: Partial<Projeto>) => problemas({ ...PADRAO, ...mudanca }).length > 0;
const casos: [string, boolean][] = [
  ["pino repetido", conflito({ direito: [17, 17] })],
  ["pino do I²C", conflito({ direito: [2, 26], componentes: ["motores", "imu"] })],
  ["pino da serial", conflito({ esquerdo: [14, 16], componentes: ["motores", "lidar"] })],
  ["pino 2 livre sem I²C", !conflito({ direito: [2, 26] })],
  ["nome com barra", conflito({ nome: "../x" })],
  ["link malformado", problemas(doLink("?visao=xyz&programa=seguir&direito=a,b&componentes=nada")).length === 0],
];
for (const [nome, ok] of casos) if (!ok) throw new Error(`Regra falhou: ${nome}`);
console.log(`${Object.keys(lista).length} projetos em ${pasta}; ${casos.length} regras conferidas`);
