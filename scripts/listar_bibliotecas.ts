// Lista os pacotes das bibliotecas extras. Uso: npm run -s bibliotecas -- pip | apt | modulos
import { BIBLIOTECAS, pacotesApt, pacotesPip } from "../lib/gerador/bibliotecas.ts";

const ids = BIBLIOTECAS.map((b) => b.id);
const listas: Record<string, string[]> = { pip: pacotesPip(ids), apt: pacotesApt(ids), modulos: BIBLIOTECAS.map((b) => b.modulo ?? b.id) };
const lista = listas[process.argv[2] ?? ""];
if (!lista) throw new Error("Informe pip, apt ou modulos.");
console.log(lista.join("\n"));
