# RoverBoot

**Use em <https://roverboot.vercel.app>.**

Gerador web de projetos para o Rover, no estilo do Spring Initializr: a pessoa escolhe os blocos e baixa um `.zip` pronto para usar com a [RoverLib](https://github.com/Rover-Project/RoverLib).

- **Blocos:** onde vai rodar (computador, simulador ou Rover), componentes, visão computacional, programa e outras bibliotecas. Escolher um bloco liga o que ele precisa.
- **Projeto vazio:** só a RoverLib, as dependências e um "Olá, mundo".
- **Configurações avançadas:** pinos, PWM, câmera (tipo, tamanho, foco, brilho, saturação...), sensores, servos e as constantes do programa.
- **Instalador:** os projetos para o Rover trazem o `instalar.sh`, que instala os pacotes do `apt`, ativa I²C, serial e câmera e cria o ambiente virtual.
- **Bibliotecas:** visão, inteligência artificial, dados e ferramentas, só com o que instala na Raspberry Pi e convive com a RoverLib.
- **Conferência:** pinos repetidos ou ocupados por I²C e serial são acusados antes de baixar.
- **Link:** as escolhas ficam no endereço da página, para compartilhar com a turma.
- **Sem servidor:** o `.zip` é montado no navegador, e o site é estático.

## Desenvolver

Requer Node.js 22.18 ou mais recente (os scripts em TypeScript rodam direto no Node).

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # site estático em out/, publicado na Vercel com as opções padrão
npm run typecheck
```

| Caminho | Conteúdo |
|---|---|
| `lib/gerador/projeto.ts` | blocos, regras entre eles, pinos e link |
| `lib/gerador/opcoes.ts` | configurações avançadas: para criar uma opção, basta uma linha na tabela |
| `lib/gerador/bibliotecas.ts` | bibliotecas extras, com os pacotes de `pip` e `apt` |
| `lib/gerador/config.ts` | `config.yaml`, a partir do template da RoverLib |
| `lib/gerador/codigo.ts` | `main.py` e `src/visao.py` |
| `lib/gerador/gerar.ts` | demais arquivos e o `.zip` |
| `lib/gerador/modelo.json` | cópia do template do `rover new` e do `rover_setup.sh` (não editar à mão) |
| `components/Gerador.tsx` | a página |

O `config.yaml` e os exemplos vêm do template do `rover new`, para o site e o comando não divergirem. O `instalar.sh` é o `rover_setup.sh`. Depois de mudar um deles na RoverLib, clonada ao lado:

```bash
npm run sync:modelo
```

## Testar os projetos gerados

Gera um projeto para cada combinação de blocos e executa todos, com imagens sintéticas no lugar da câmera e a RoverLib instalada:

```bash
npm run combinacoes
python -m pytest tests
```

Com o [RoverWeb](https://github.com/Rover-Project/RoverWeb) clonado ao lado, cinco projetos também rodam no simulador. O YOLO é testado com um modelo falso.

O workflow **Bibliotecas** instala todas as bibliotecas em uma máquina ARM, com o Python do Raspberry Pi OS Bookworm e do Trixie, e as importa. Ele roda quando a lista muda e uma vez por mês.
