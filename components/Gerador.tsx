"use client";

import { useEffect, useMemo, useState } from "react";
import { gerarArquivos, gerarZip, type Arquivos } from "@/lib/gerador/gerar";
import {
  alternarComponente, ALVOS, avisos, combina, COMPONENTES, comPrograma, comVisao, CORES, doLink, EXTRAS, OBJETOS, PADRAO,
  paraLink, problemas, PROGRAMAS, RESOLUCOES, VISOES, type Bloco, type Par, type Projeto,
} from "@/lib/gerador/projeto";

/** Os mais úteis primeiro. */
const ORDEM = ["main.py", "src/visao.py", "config.yaml", "requirements.txt", "README.md"];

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

function Pinos({ rotulo, valor, mudar }: { rotulo: string; valor: Par; mudar: (v: Par) => void }) {
  return (
    <div className="campo" role="group" aria-label={rotulo}>
      <span>{rotulo}</span>
      <span>
        {[0, 1].map((i) => (
          <input
            key={i} type="number" min={2} max={27} aria-label={`${rotulo}, pino ${i + 1}`}
            value={Number.isNaN(valor[i]) ? "" : valor[i]}
            onChange={(e) => mudar(valor.map((v, j) => (j === i ? e.target.valueAsNumber : v)) as Par)}
          />
        ))}
      </span>
    </div>
  );
}

export function Gerador() {
  const [p, setP] = useState<Projeto>(PADRAO);
  const [lido, setLido] = useState(false);
  const [aberto, setAberto] = useState("main.py");
  const [recado, setRecado] = useState("");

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

        <fieldset>
          <legend>Projeto</legend>
          <label className="campo">
            <span>Nome da pasta</span>
            <input value={p.nome} maxLength={60} spellCheck={false} autoComplete="off" onChange={(e) => mudar({ nome: e.target.value })} />
          </label>
        </fieldset>

        <Blocos titulo="Onde vai rodar primeiro" tipo="radio" lista={ALVOS} marcados={[p.alvo]} escolher={(alvo) => mudar({ alvo })} />

        <Blocos titulo="Componentes" tipo="checkbox" lista={COMPONENTES} marcados={p.componentes} escolher={(c) => setP(alternarComponente(p, c))} />

        <Blocos titulo="Visão computacional" tipo="radio" lista={VISOES} marcados={[p.visao]} escolher={(v) => setP(comVisao(p, v))} />

        <Blocos titulo="Programa" tipo="radio" lista={PROGRAMAS.filter((x) => combina(x.id, p.visao))} marcados={[p.programa]} escolher={(x) => setP(comPrograma(p, x))} />

        <fieldset>
          <legend>Ajustes</legend>
          <div className="campos">
            {usaCor && <Selecao rotulo="Cor do alvo" valor={p.cor} opcoes={CORES} mudar={(cor) => mudar({ cor })} />}
            {p.visao === "yolo" && <Selecao rotulo="Objeto" valor={p.objeto} opcoes={OBJETOS} mudar={(objeto) => mudar({ objeto })} />}
            {p.componentes.includes("camera") && (
              <Selecao rotulo="Imagem" valor={p.resolucao} opcoes={RESOLUCOES.map((r) => ({ id: r, nome: r.replace("x", " × ") }))} mudar={(resolucao) => mudar({ resolucao })} />
            )}
            {p.componentes.includes("motores") && (
              <>
                <Pinos rotulo="Pinos do motor direito" valor={p.direito} mudar={(direito) => mudar({ direito })} />
                <Pinos rotulo="Pinos do motor esquerdo" valor={p.esquerdo} mudar={(esquerdo) => mudar({ esquerdo })} />
              </>
            )}
          </div>
          {p.visao !== "nenhuma" && (
            <label className="marcar">
              <input type="checkbox" checked={p.janela} onChange={() => mudar({ janela: !p.janela })} />
              Mostrar a imagem em uma janela
            </label>
          )}
        </fieldset>

        <Blocos
          titulo="Outras bibliotecas" tipo="checkbox" lista={EXTRAS} marcados={p.extras}
          escolher={(e) => mudar({ extras: EXTRAS.map((x) => x.id).filter((x) => (x === e) !== p.extras.includes(x)) })}
        />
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
