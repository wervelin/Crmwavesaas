import comunidade from "@/config/comunidade.json";
import { unstable_cache } from "next/cache";
import { z } from "zod";

import { newerOfficialRelease } from "./runtime-identity";

const release = z.object({
  tag_name: z.string().regex(/^v?\d+\.\d+\.\d+$/),
  draft: z.literal(false),
  prerelease: z.literal(false),
});

export interface ReleaseDaComunidade {
  version: string;
  url: string;
  comparison: "newer" | "current" | "unknown";
}

/** Consulta pública independente do fork. Nunca autoriza instalar uma imagem. */
const consultarPublicacao = unstable_cache(
  async (): Promise<string | null> => {
    try {
      const resposta = await fetch(
        `https://api.github.com/repos/${comunidade.repositorio_oficial}/releases/latest`,
        {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!resposta.ok) return null;
      const dado = release.safeParse(await resposta.json());
      if (!dado.success) return null;
      return dado.data.tag_name;
    } catch {
      return null;
    }
  },
  ["release-oficial-comunidade"],
  { revalidate: 900 },
);

export async function lerReleaseDaComunidade(
  versaoConfirmada: string | null,
): Promise<ReleaseDaComunidade | null> {
  try {
    const version = await consultarPublicacao();
    if (!version) return null;
    const comparacao = versaoConfirmada ? newerOfficialRelease(versaoConfirmada, version) : null;
    return {
      version,
      url: `https://github.com/${comunidade.repositorio_oficial}/releases/tag/${encodeURIComponent(version)}`,
      comparison: comparacao === null ? "unknown" : comparacao ? "newer" : "current",
    };
  } catch {
    // Falha de consulta não significa que a instalação está atualizada.
    return null;
  }
}
