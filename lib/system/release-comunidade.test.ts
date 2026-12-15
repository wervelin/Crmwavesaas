import comunidade from "@/config/comunidade.json";
import { afterEach, describe, expect, it, vi } from "vitest";

import { lerReleaseDaComunidade } from "./release-comunidade";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

afterEach(() => vi.unstubAllGlobals());

function resposta(body: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: async () => body });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("aviso público independente da autorização de instalar", () => {
  it("consulta o oficial mesmo quando a instalação usa um fork", async () => {
    const fetchMock = resposta({ tag_name: "v1.151.0", draft: false, prerelease: false });
    expect(await lerReleaseDaComunidade("1.150.0")).toEqual({
      version: "v1.151.0",
      comparison: "newer",
      url: `https://github.com/${comunidade.repositorio_oficial}/releases/tag/v1.151.0`,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.github.com/repos/${comunidade.repositorio_oficial}/releases/latest`,
      expect.objectContaining({ headers: { Accept: "application/vnd.github+json" } }),
    );
  });
  it("não declara atualização disponível quando a versão instalada é desconhecida", async () => {
    resposta({ tag_name: "v1.151.0", draft: false, prerelease: false });
    expect(await lerReleaseDaComunidade(null)).toMatchObject({ comparison: "unknown" });
    expect(await lerReleaseDaComunidade("45b21f4")).toMatchObject({ comparison: "unknown" });
  });
  it.each(["1.151.0", "1.152.0"])(
    "não anuncia atualização de %s para uma versão igual ou anterior",
    async (base) => {
      resposta({ tag_name: "v1.151.0", draft: false, prerelease: false });
      expect(await lerReleaseDaComunidade(base)).toMatchObject({ comparison: "current" });
    },
  );
  it.each([
    { tag_name: "v1.151.0", draft: true, prerelease: false },
    { tag_name: "v1.151.0", draft: false, prerelease: true },
    { tag_name: "javascript:alert(1)", draft: false, prerelease: false },
    {},
  ])("recusa publicação inválida ou não estável", async (body) => {
    resposta(body);
    expect(await lerReleaseDaComunidade("1.150.0")).toBeNull();
  });
  it("falhas de rede ou HTTP deixam a consulta indisponível", async () => {
    resposta({}, false);
    expect(await lerReleaseDaComunidade("1.150.0")).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await lerReleaseDaComunidade("1.150.0")).toBeNull();
  });
});
