// Copia o template do `rover new` e o instalador (RoverLib) para lib/gerador/modelo.json.
// Uso: npm run sync:modelo [-- --check] [-- caminho/para/RoverLib]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const lib = path.resolve(args.find((a) => !a.startsWith("--")) ?? "../RoverLib");
const origem = path.join(lib, "src/roverlib/cli/templates/project");
const destino = "lib/gerador/modelo.json";
if (!fs.existsSync(origem)) {
  console.error(`Template não encontrado em ${origem}`);
  process.exit(1);
}
const arquivos = {};
for (const f of fs.readdirSync(origem, { recursive: true }).map(String).sort()) {
  if (f.includes("__pycache__") || !fs.statSync(path.join(origem, f)).isFile()) continue;
  arquivos[f.split(path.sep).join("/")] = fs.readFileSync(path.join(origem, f), "utf8");
}
arquivos["instalar.sh"] = fs.readFileSync(path.join(lib, "rover_setup.sh"), "utf8");
const novo = JSON.stringify(arquivos, null, 2) + "\n";
const igual = fs.existsSync(destino) && fs.readFileSync(destino, "utf8") === novo;
if (args.includes("--check")) {
  console.log(igual ? "O modelo está igual ao da RoverLib." : "O modelo está diferente: rode npm run sync:modelo.");
  process.exit(igual ? 0 : 1);
}
fs.writeFileSync(destino, novo);
console.log(`${Object.keys(arquivos).length} arquivos em ${destino}`);
