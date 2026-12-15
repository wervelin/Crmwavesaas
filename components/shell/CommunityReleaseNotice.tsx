"use client";

import { useT } from "@/hooks/i18n/useT";
import type { ReleaseDaComunidade } from "@/lib/system/release-comunidade";

/** Um aviso de publicação não concede permissão ao atualizador nativo. */
export function CommunityReleaseNotice({ release }: { release?: ReleaseDaComunidade | null }) {
  const t = useT();
  if (!release || release.comparison === "current") return null;
  return (
    <aside className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
      <p className="font-medium">
        {t(
          release.comparison === "newer"
            ? "Nova versão oficial disponível"
            : "Versão oficial publicada",
        )}
        {" · "}
        {release.version.replace(/^v/i, "")}
      </p>
      <p className="mt-1 text-muted-foreground">
        {t(
          release.comparison === "newer"
            ? "Revise as mudanças oficiais antes de atualizar sua instalação personalizada manualmente."
            : "A comparação com a instalação está pendente. Consulte as mudanças oficiais antes de atualizar manualmente.",
        )}
      </p>
      <a
        className="mt-2 inline-block font-medium underline underline-offset-4"
        href={release.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("Ver mudanças no GitHub")}
      </a>
    </aside>
  );
}
