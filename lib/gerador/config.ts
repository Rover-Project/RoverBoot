/** config.yaml: o do `rover new`, com as seções escolhidas ativadas. */
import modelo from "./modelo.json" with { type: "json" };
import { opcoesDe, valorDe, type Valor } from "./opcoes.ts";
import type { Componente, Projeto } from "./projeto.ts";

const SECOES: Record<string, Componente> = { motors: "motores", camera: "camera", lidar: "lidar", imu: "imu", pan_tilt: "pan_tilt" };

/** Define um valor da seção: troca a linha existente (mesmo comentada) ou acrescenta outra no fim do bloco. */
function definir(texto: string, caminho: string[], valor: Valor, nota = ""): string {
  const linhas = texto.split("\n");
  const recuo = (n: number) => linhas[n].match(/^ */)![0].length;
  const escrito = Array.isArray(valor) ? `[${valor.join(", ")}]` : String(valor);
  let pai = -1, fim = linhas.length;
  for (const [nivel, chave] of caminho.entries()) {
    const margem = " ".repeat(2 * nivel);
    const inicio = pai + 1;
    const achada = linhas.findIndex((l, i) => i >= inicio && i < fim && new RegExp(`^${margem}#?${chave}:`).test(l));
    if (nivel < caminho.length - 1) {
      if (achada < 0) throw new Error(`O template do config.yaml mudou: não achei ${caminho.join(".")}`);
      pai = achada;
      let i = pai + 1;
      while (i < fim && linhas[i].trim() && recuo(i) > 2 * nivel) i++;
      fim = i;
    } else if (achada >= 0) {
      const [, antes, comentario = ""] = linhas[achada].match(/^( *#?[a-z_]+: *(?:\[[^\]]*\]|[^\s#]+) *)(#.*)?$/)!;
      const nova = `${margem}${chave}: ${escrito}`;
      linhas[achada] = comentario ? `${nova.padEnd(antes.length - 1)} ${comentario}` : nova;
    } else {
      const nova = `${margem}${chave}: ${escrito}`;
      linhas.splice(fim, 0, nota ? `${nova.padEnd(24)} # ${nota}` : nova);
    }
  }
  return linhas.join("\n");
}

/** O que as opções escolhidas mudam no config.yaml, como pares de caminho e valor. */
function mudancas(p: Projeto, componente: Componente): [string, Valor, string?][] {
  const lista: [string, Valor, string?][] = [];
  if (componente === "motores") {
    lista.push(["motors.right", p.direito], ["motors.left", p.esquerdo]);
    // Programas que repetem o comando a cada ciclo: se travarem, o Rover para sozinho
    if (p.programa === "seguir" || p.programa === "desviar") lista.push(["motors.command_timeout", p.visao === "yolo" ? "2.0" : "0.5"]);
  }
  if (componente === "camera") {
    const [largura, altura] = p.resolucao.split("x");
    lista.push(["camera.width", largura], ["camera.height", altura]);
    if (valorDe(p, "camera._tipo") === "webcam") lista.push(["camera.webcam", true]);
  }
  for (const o of opcoesDe(p)) {
    const v = p.avancado[o.id];
    if (o.grupo !== componente || v === undefined) continue;
    if (o.id === "camera._foco") {
      const dioptrias = Number((100 / Number(valorDe(p, "camera._distancia_foco"))).toFixed(2));
      lista.push(["camera.focus", v === "fixo" ? dioptrias : v]);
    } else if (!o.id.includes("._")) {
      lista.push([o.id, v, o.nota]);
    }
  }
  return lista;
}

export function gerarConfig(p: Projeto): string {
  // Cada seção do template começa com "# ---------- Título ----------"
  const [abertura, ...partes] = modelo["config.yaml"].split(/^(?=# -{5,} )/m);
  const achadas = new Set<string>();
  const secoes = partes.map((parte) => {
    const chave = parte.match(/^#?([a-z_]+):/m)?.[1] ?? "";
    const componente = SECOES[chave];
    if (!componente) return parte;
    achadas.add(chave);
    const comentada = new RegExp(`^#${chave}:`, "m").test(parte);
    if (!p.componentes.includes(componente)) {
      return comentada ? parte : parte.replace(/^(?=[a-z ])/gm, "#");
    }
    let t = comentada ? parte.replace(/^# Remova os "#" abaixo para .*?(?:\. |\.\n)/m, (m) => (m.endsWith("\n") ? "" : "# ")).replace(/^#(?=[a-z_]+:|  )/gm, "") : parte;
    for (const [id, valor, nota] of mudancas(p, componente)) t = definir(t, id.split("."), valor, nota);
    return t;
  });
  const faltam = Object.keys(SECOES).filter((s) => !achadas.has(s));
  if (faltam.length) throw new Error(`O template do config.yaml mudou: faltam as seções ${faltam.join(", ")}`);
  return abertura + secoes.join("");
}
