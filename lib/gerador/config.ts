/** config.yaml: o do `rover new`, com as seções escolhidas ativadas. */
import modelo from "./modelo.json" with { type: "json" };
import type { Componente, Projeto } from "./projeto.ts";

const SECOES: Record<string, Componente> = { motors: "motores", camera: "camera", lidar: "lidar", imu: "imu", pan_tilt: "pan_tilt" };

/** Troca que precisa acontecer: se o template mudar, o gerador falha em vez de ignorar a escolha. */
function trocar(texto: string, de: string | RegExp, para: string): string {
  const novo = texto.replace(de, para);
  if (novo === texto && !texto.includes(para)) throw new Error(`O template do config.yaml mudou: não achei ${de}`);
  return novo;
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
    if (componente === "motores") {
      t = trocar(t, /right: \[\d+, \d+\]/, `right: [${p.direito.join(", ")}]`);
      t = trocar(t, /left: \[\d+, \d+\]/, `left: [${p.esquerdo.join(", ")}]`);
      // Programas que repetem o comando a cada ciclo: se travarem, o Rover para sozinho
      if (p.programa === "seguir" || p.programa === "desviar")
        t = trocar(t, /#command_timeout: [\d.]+ /, `command_timeout: ${p.visao === "yolo" ? "2.0" : "0.5"} `);
    }
    if (componente === "camera") {
      const [largura, altura] = p.resolucao.split("x");
      t = trocar(t, /width: \d+/, `width: ${largura}`);
      t = trocar(t, /height: \d+/, `height: ${altura}`);
    }
    return t;
  });
  const faltam = Object.keys(SECOES).filter((s) => !achadas.has(s));
  if (faltam.length) throw new Error(`O template do config.yaml mudou: faltam as seções ${faltam.join(", ")}`);
  return abertura + secoes.join("");
}
