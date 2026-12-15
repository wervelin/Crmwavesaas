import comunidade from "@/config/comunidade.json";
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SystemVersion } from "@/hooks/system/useSystemVersion";

const state = vi.hoisted(() => ({ data: {} as SystemVersion }));
vi.mock("@/hooks/system/useSystemVersion", () => ({ useSystemVersion: () => state }));
vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (text: string) => text }));
vi.mock("@/lib/ui/icons", () => ({ ArrowCircleUp: () => <span /> }));
vi.mock("next/link", () => ({
  default: ({ children, ...props }: React.ComponentProps<"a">) => <a {...props}>{children}</a>,
}));

import { VersionFooter } from "./VersionFooter";

afterEach(cleanup);

const published = {
  version: "v1.151.0",
  url: `https://github.com/${comunidade.repositorio_oficial}/releases/tag/v1.151.0`,
  comparison: "unknown" as const,
};

function show(overrides: Partial<SystemVersion> = {}, collapsed = false) {
  state.data = {
    current_version: "",
    is_owner: true,
    update_available: false,
    identity: {
      status: "partial",
      base_version: null,
      revision: null,
      customized: null,
      confirmed_at: null,
    },
    community_release: published,
    ...overrides,
  };
  render(<VersionFooter collapsed={collapsed} />);
}

describe("aviso da comunidade sem liberar atualização automática", () => {
  it("identidade pendente mostra publicação e conserva o diagnóstico", () => {
    show();
    expect(screen.getByText("Versão oficial publicada", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Execução não confirmada")).toBeInTheDocument();
    expect(screen.queryByText("Nova versão oficial disponível")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver mudanças no GitHub" })).toHaveAttribute(
      "href",
      published.url,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("personalização com base conhecida anuncia versão mais nova pelo caminho manual", () => {
    show({
      current_version: "1.150.0",
      update_available: true,
      identity: {
        status: "confirmed",
        base_version: "1.150.0",
        revision: "a".repeat(40),
        customized: true,
        confirmed_at: null,
      },
      community_release: { ...published, comparison: "newer" },
    });
    expect(screen.getByText(/Nova versão oficial disponível/)).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", published.url);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("uma publicação igual ou anterior não acende alerta", () => {
    show({ community_release: { ...published, comparison: "current" } });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
  it("falha da consulta não vira mensagem de instalação atualizada", () => {
    show({ community_release: null });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Execução não confirmada")).toBeInTheDocument();
  });
  it("quem não administra não recebe o aviso operacional", () => {
    show({ is_owner: false });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
  it("sidebar recolhida mantém uma porta para o painel", () => {
    show({}, true);
    expect(screen.getByRole("link", { name: "Versão oficial publicada" })).toHaveAttribute(
      "href",
      "/app/settings/atualizacao",
    );
  });
});

// Contratos anteriores continuam exercitados, além do novo caminho manual.
describe("installed version remains visible beside the update notice", () => {
  it("shows the reported installed version and the newer release separately", () => {
    show({
      current_version: "1.2.0",
      latest_version: "v1.3.0",
      update_available: true,
      identity: undefined,
      community_release: null,
    });
    expect(screen.getByText(/1\.2\.0/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /1\.3\.0/ })).toBeTruthy();
  });
  it("still shows the installed version when no update is offered", () => {
    show({
      current_version: "1.2.0",
      update_available: false,
      identity: undefined,
      community_release: null,
    });
    expect(screen.getByText(/1\.2\.0/)).toBeTruthy();
  });
});
