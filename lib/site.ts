/** Dados gerais do site. */
export const site = {
  name: "RoverBoot",
  description: "Escolha sensores, visão e programa e baixe um projeto pronto para o Rover.",
  repo: "https://github.com/Rover-Project/RoverBoot",
};

/** Prefixo do site quando publicado em subpasta. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const withBase = (path: string) => `${basePath}${path}`;
