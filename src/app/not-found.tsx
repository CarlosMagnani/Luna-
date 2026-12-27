import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page plain">
      <h1 className="title">Página não encontrada.</h1>
      <Link href="/">Voltar ao dia</Link>
    </main>
  );
}
