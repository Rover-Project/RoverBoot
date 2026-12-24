"use client";

import { useEffect, useMemo, useState } from "react";
import { BIBLIOTECAS, GRUPOS } from "@/lib/gerador/bibliotecas";
import { constantes } from "@/lib/gerador/codigo";
import { gerarArquivos, gerarZip, type Arquivos } from "@/lib/gerador/gerar";
import { comOpcao, opcoesDe, valorDe, type Opcao, type Valor } from "@/lib/gerador/opcoes";
import {
  alternarComponente, ALVOS, avisos, combina, COMPONENTES, comPrograma, comVazio, comVisao, CORES, doLink, OBJETOS, PADRAO,
  paraLink, problemas, PROGRAMAS, RESOLUCOES, VISOES, type Bloco, type Par, type Projeto,
} from "@/lib/gerador/projeto";

/** Os mais úteis primeiro. */
const ORDEM = ["main.py", "src/visao.py", "config.yaml", "requirements.txt", "instalar.sh", "pacotes-apt.txt", "README.md"];
const INICIOS: Bloco<"pronto" | "vazio">[] = [
  { id: "pronto", nome: "Com programa pronto", texto: "Escolha a visão e o que o Rover faz" },
  { id: "vazio", nome: "Projeto vazio", texto: "Só a RoverLib, as dependências e um olá, mundo" },
];

function Blocos<T extends string>({ titulo, tipo, lista, marcados, escolher }: {
  titulo: string; tipo: "radio" | "checkbox"; lista: Bloco<T>[]; marcados: readonly T[]; escolher: (id: T) => void;
}) {
  return (
    <fieldset>
      <legend>{titulo}</legend>
      <div className="blocos">
        {lista.map((b) => (
          <label key={b.id} className="bloco">
            <input type={tipo} name={titulo} checked={marcados.includes(b.id)} onChange={() => escolher(b.id)} />
            <strong>{b.nome}</strong>
            <span>{b.texto}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Selecao<T extends string>({ rotulo, valor, opcoes, mudar }: {
  rotulo: string; valor: T; opcoes: { id: T; nome: string }[]; mudar: (v: T) => void;
}) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <select value={valor} onChange={(e) => mudar(e.target.value as T)}>
        {opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
    </label>
  );
}

const nan = (n: unknown) => (typeof n === "number" && !Number.isNaN(n) ? n : "");

function DoisNumeros({ rotulo, nomes, valor, min, max, ajuda, mudar }: {
  rotulo: string; nomes: [string, string]; valor: Par; min: number; max: number; ajuda?: string; mudar: (v: Par) => void;
}) {
  return (
    <div className="campo" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      <span className="par">
        {[0, 1].map((i) => (
          <input
            key={i} type="number" min={min} max={max} aria-label={`${rotulo}, ${nomes[i]}`} value={nan(valor[i])}
            onChange={(e) => mudar(valor.map((v, j) => (j === i ? e.target.valueAsNumber : v)) as Par)}
          />
        ))}
      </span>
      {ajuda && <small>{ajuda}</small>}
    </div>
  );
}

function CampoOpcao({ o, valor, mudar }: { o: Opcao; valor: Valor | null; mudar: (v: Valor | null) => void }) {
  if (o.tipo === "par") return <DoisNumeros rotulo={o.nome} nomes={o.rotulos!} valor={valor as Par} min={o.min!} max={o.max!} ajuda={o.ajuda} mudar={mudar} />;
  if (o.tipo === "sim") {
    return (
      <div className="campo">
        <label className="marcar"><input type="checkbox" checked={valor === true} onChange={(e) => mudar(e.target.checked)} />{o.nome}</label>
        {o.ajuda && <small>{o.ajuda}</small>}
      </div>
    );
  }
  return (
    <label className="campo">
      <span>{o.nome}</span>
      {o.tipo === "escolha" ? (
        <select value={String(valor)} onChange={(e) => mudar(e.target.value)}>
          {o.opcoes!.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
        </select>
      ) : o.tipo === "texto" ? (
        <input value={String(valor)} spellCheck={false} autoComplete="off" onChange={(e) => mudar(e.target.value)} />
      ) : (
        <input
          type="number" min={o.min} max={o.max} step={o.passo === 1 ? 1 : "any"} value={nan(valor)} placeholder={o.padrao === null ? "opcional" : undefined}
          onChange={(e) => mudar(e.target.value === "" && !e.target.validity.badInput && o.padrao === null ? null : e.target.valueAsNumber)}
        />
      )}
      {o.ajuda && <small>{o.ajuda}</small>}
    </label>
  );
}

function Avancadas({ p, setP }: { p: Projeto; setP: (p: Projeto) => void }) {
  const doPrograma = constantes(p);
  const opcoes = opcoesDe(p);
  const [largura, altura] = p.resolucao.split("x").map((n) => (n ? Number(n) : NaN));
  const lado = (n: number) => (Number.isNaN(n) ? "" : n);
  const mudados = Object.keys(p.avancado).length;
  return (
    <>
      <p className="boot-abertura">Os valores iniciais servem para o Rover padrão. Só aparece aqui o que o seu projeto usa.</p>
      {COMPONENTES.filter((c) => p.componentes.includes(c.id)).map((c) => (
        <fieldset key={c.id}>
          <legend>{c.nome}</legend>
          <div className="campos avancados">
            {c.id === "motores" && (
              <>
                <DoisNumeros rotulo="Pinos do motor direito" nomes={["in3", "in4"]} valor={p.direito} min={2} max={27} ajuda="Entradas in3 e in4 da ponte-H (BCM)" mudar={(direito) => setP({ ...p, direito })} />
                <DoisNumeros rotulo="Pinos do motor esquerdo" nomes={["in1", "in2"]} valor={p.esquerdo} min={2} max={27} ajuda="Entradas in1 e in2 da ponte-H (BCM)" mudar={(esquerdo) => setP({ ...p, esquerdo })} />
              </>
            )}
            {c.id === "camera" && (
              <DoisNumeros rotulo="Tamanho da imagem (pixels)" nomes={["largura", "altura"]} valor={[largura, altura]} min={64} max={4656} ajuda="Largura e altura" mudar={([l, a]) => setP({ ...p, resolucao: `${lado(l)}x${lado(a)}` })} />
            )}
            {opcoes.filter((o) => o.grupo === c.id).map((o) => (
              <CampoOpcao key={o.id} o={o} valor={valorDe(p, o.id)} mudar={(v) => setP(comOpcao(p, o.id, v))} />
            ))}
          </div>
        </fieldset>
      ))}
      {doPrograma.length > 0 && (
        <fieldset>
          <legend>Programa</legend>
          <div className="campos avancados">
            {doPrograma.map((c) => (
              <label key={c.id} className="campo">
                <span className="constante">{c.nome}</span>
                <input type="number" min={0} max={c.max} step="any" value={nan(p.avancado[c.id] ?? c.padrao)} onChange={(e) => setP(comOpcao(p, c.id, e.target.valueAsNumber, c.padrao))} />
                {c.ajuda && <small>{c.ajuda}</small>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {!p.componentes.length && !doPrograma.length && <p>Ligue um componente na aba Projeto para configurá-lo aqui.</p>}
      <button
        type="button" className="btn"
        disabled={!mudados && p.resolucao === PADRAO.resolucao && String([p.direito, p.esquerdo]) === String([PADRAO.direito, PADRAO.esquerdo])}
        onClick={() => setP({ ...p, avancado: {}, resolucao: PADRAO.resolucao, direito: PADRAO.direito, esquerdo: PADRAO.esquerdo })}
      >
        Restaurar os valores iniciais
      </button>
    </>
  );
}

export function Gerador() {
  const [p, setP] = useState<Projeto>(PADRAO);
  const [lido, setLido] = useState(false);
  const [aberto, setAberto] = useState("main.py");
  const [recado, setRecado] = useState("");
  const [aba, setAba] = useState<"projeto" | "avancadas">("projeto");

  // As escolhas ficam no endereço, para compartilhar ou voltar depois
  useEffect(() => {
    setP(doLink(window.location.search));
    setLido(true);
  }, []);
  useEffect(() => {
    if (!lido) return;
    const q = paraLink(p);
    window.history.replaceState(window.history.state, "", window.location.pathname + (q ? `?${q}` : ""));
    setRecado("");
  }, [p, lido]);

  const erros = problemas(p);
  const notas = avisos(p);
  const valido = erros.length === 0;
  const arquivos = useMemo<Arquivos>(() => (valido ? gerarArquivos(p) : {}), [p, valido]);
  const nomes = Object.keys(arquivos)
    .filter((f) => !f.endsWith("__init__.py") && f !== ".gitignore")
    .sort((a, b) => (ORDEM.indexOf(a) + 1 || 99) - (ORDEM.indexOf(b) + 1 || 99));
  const mostrado = nomes.includes(aberto) ? aberto : "main.py";
  const mudar = (m: Partial<Projeto>) => setP({ ...p, ...m });
  const vazio = p.programa === "vazio";
  const resolucoes = RESOLUCOES.includes(p.resolucao) ? RESOLUCOES : [...RESOLUCOES, p.resolucao];
  const usaCor = p.visao === "cor" || p.visao === "circulo";

  function baixar() {
    const url = URL.createObjectURL(new Blob([gerarZip(p)], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.nome}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setRecado("Link copiado.");
    } catch {
      setRecado("Não foi possível copiar. O link é o endereço desta página.");
    }
  }

  return (
    <main id="conteudo" className="boot">
      <form onSubmit={(e) => e.preventDefault()}>
        <h1>Monte seu projeto para o Rover</h1>
        <p className="boot-abertura">Escolha os blocos e baixe um .zip pronto para executar. O que um bloco precisa é ligado junto com ele.</p>

        <div className="secoes" role="tablist" aria-label="Etapas">
          <button type="button" role="tab" aria-selected={aba === "projeto"} onClick={() => setAba("projeto")}>Projeto</button>
          <button type="button" role="tab" aria-selected={aba === "avancadas"} onClick={() => setAba("avancadas")}>Configurações avançadas</button>
        </div>

        {aba === "avancadas" ? <div role="tabpanel" aria-label="Configurações avançadas"><Avancadas p={p} setP={setP} /></div> : (
          <div role="tabpanel" aria-label="Projeto">
            <fieldset>
              <legend>Nome</legend>
              <label className="campo">
                <span>Nome da pasta</span>
                <input value={p.nome} maxLength={60} spellCheck={false} autoComplete="off" onChange={(e) => mudar({ nome: e.target.value })} />
              </label>
            </fieldset>

            <Blocos titulo="Começar com" tipo="radio" lista={INICIOS} marcados={[vazio ? "vazio" : "pronto"]} escolher={(x) => setP(comVazio(p, x === "vazio"))} />

            <Blocos titulo="Onde vai rodar primeiro" tipo="radio" lista={ALVOS} marcados={[p.alvo]} escolher={(alvo) => mudar({ alvo })} />

            <Blocos titulo={vazio ? "Componentes no config.yaml (opcional)" : "Componentes"} tipo="checkbox" lista={COMPONENTES} marcados={p.componentes} escolher={(c) => setP(alternarComponente(p, c))} />

            {!vazio && (
              <>
                <Blocos titulo="Visão computacional" tipo="radio" lista={VISOES} marcados={[p.visao]} escolher={(v) => setP(comVisao(p, v))} />
                <Blocos titulo="Programa" tipo="radio" lista={PROGRAMAS.filter((x) => x.id !== "vazio" && combina(x.id, p.visao))} marcados={[p.programa]} escolher={(x) => setP(comPrograma(p, x))} />
              </>
            )}

            {p.componentes.includes("camera") && (
              <fieldset>
                <legend>Ajustes da câmera</legend>
                <div className="campos">
                  {usaCor && <Selecao rotulo="Cor do alvo" valor={p.cor} opcoes={CORES} mudar={(cor) => mudar({ cor })} />}
                  {p.visao === "yolo" && <Selecao rotulo="Objeto" valor={p.objeto} opcoes={OBJETOS} mudar={(objeto) => mudar({ objeto })} />}
                  <Selecao rotulo="Imagem" valor={p.resolucao} opcoes={resolucoes.map((r) => ({ id: r, nome: r.replace("x", " × ") }))} mudar={(resolucao) => mudar({ resolucao })} />
                </div>
                {p.visao !== "nenhuma" && (
                  <label className="marcar">
                    <input type="checkbox" checked={p.janela} onChange={() => mudar({ janela: !p.janela })} />
                    Mostrar a imagem em uma janela
                  </label>
                )}
              </fieldset>
            )}

            <h2>Bibliotecas</h2>
            <p className="nota">A RoverLib já instala o OpenCV (que também lê QR Code, ArUco e AprilTags), o NumPy e o Matplotlib.</p>
            {GRUPOS.map((g) => (
              <Blocos
                key={g.nome} titulo={g.nome} tipo="checkbox" lista={g.itens} marcados={p.extras}
                escolher={(e) => mudar({ extras: BIBLIOTECAS.map((x) => x.id).filter((x) => (x === e) !== p.extras.includes(x)) })}
              />
            ))}
          </div>
        )}
      </form>

      <section className="previa" aria-label="Projeto gerado">
        <div aria-live="polite">
          {!valido && <ul className="erros">{erros.map((e) => <li key={e}>{e}</li>)}</ul>}
          {valido && notas.length > 0 && <ul className="avisos">{notas.map((n) => <li key={n}>{n}</li>)}</ul>}
        </div>
        <div className="acoes">
          <button type="button" className="btn btn-principal" disabled={!valido} onClick={baixar}>
            Baixar {valido ? `${p.nome}.zip` : "projeto"}
          </button>
          <button type="button" className="btn" onClick={copiarLink}>Copiar link</button>
          <span role="status" style={{ alignSelf: "center" }}>{recado}</span>
        </div>
        {valido && (
          <div className="arquivos">
            <div className="abas" role="tablist" aria-label="Arquivos do projeto">
              {nomes.map((f) => (
                <button key={f} type="button" role="tab" aria-selected={f === mostrado} onClick={() => setAberto(f)}>{f}</button>
              ))}
            </div>
            <pre role="tabpanel" tabIndex={0} aria-label={mostrado}><code>{arquivos[mostrado]}</code></pre>
          </div>
        )}
      </section>
    </main>
  );
}
