import { describe, expect, it } from "vitest";
import { buildMontagePdfBlob } from "./montagePdf.js";

// JPEG mínimo de 1x1 píxel válido en base64.
const TINY_JPEG_DATA_URL =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

describe("buildMontagePdfBlob", () => {
  it("genera un PDF 1.4 válido con la imagen JPEG embebida y metadatos en español", async () => {
    const blob = buildMontagePdfBlob({
      dataUrl: TINY_JPEG_DATA_URL,
      width: 800,
      height: 1000,
      title: "Dluxo DL-21001",
      subtitle: "56 x 17 mm · cat-eye",
      dateStr: "21 de diciembre de 2026",
    });

    expect(blob.type).toBe("application/pdf");
    const buf = new Uint8Array(await blob.arrayBuffer());
    const ascii = new TextDecoder("latin1").decode(buf);

    expect(ascii.startsWith("%PDF-1.4\n")).toBe(true);
    expect(ascii).toContain("/Filter /DCTDecode");
    expect(ascii).toContain("/Width 800 /Height 1000");
    expect(ascii).toContain("Dluxo DL-21001");
    expect(ascii).toContain("Grupo Prisma Visi\\363n");
    expect(ascii).toContain("%%EOF");

    // Verificar que el desplazamiento de startxref apunta exactamente a "xref".
    const match = ascii.match(/startxref\n(\d+)\n%%EOF/);
    expect(match).not.toBeNull();
    const xrefOffset = Number(match[1]);
    expect(ascii.slice(xrefOffset, xrefOffset + 4)).toBe("xref");
  });

  it("falla de forma explícita si el data URL no es JPEG", () => {
    expect(() =>
      buildMontagePdfBlob({
        dataUrl: "data:image/png;base64,AAAA",
        width: 100,
        height: 100,
      }),
    ).toThrow(/JPEG/i);
  });
});
