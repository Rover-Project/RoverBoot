import Link from "next/link";

export default function NotFound() {
  return (
    <main id="conteudo" className="boot">
      <article>
        <h1>Página não encontrada</h1>
        <p>O endereço pode ter mudado. Volte para o <Link href="/">gerador</Link>.</p>
      </article>
    </main>
  );
}
