import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Minhas Receitas",
    short_name: "Minhas Receitas",
    description:
      "Seu livro de receitas pessoal no celular — medidas, porções, timers e compartilhamento prático.",
    start_url: "/",
    display: "standalone",
    background_color: "#E8F2FB",
    theme_color: "#2F5AD9",
    lang: "pt-BR",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
