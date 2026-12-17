import { afterEach, describe, expect, it, vi } from "vitest";
import {
  STOCK_CATALOG_URL,
  STOCK_MANIFEST_URL,
  enrichFramesWithStock,
  loadStockCatalog,
  loadStockManifest,
  mergeCatalogFrames,
  resetStockCaches,
  stockFrameFromEntry,
  stockFramesFromCatalog,
} from "./stockCatalog.js";

const ENTRY = {
  id: "dluxo-dl21001",
  slug: "dluxo-dl21001",
  referencia: "DL-21001",
  nombre: "Dluxo DL-21001",
  marca: "Dluxo",
  modelo: "dluxo-dl21001",
  forma: "cat-eye",
  A_mm: 56,
  B_mm: 44,
  D_mm: 17,
  varilla_mm: 145,
  ancho_total_mm: 142.9,
  frame_pd_mm: 73,
  talla: "L",
  material: "acetato",
  material_detalle: "Acetato Alta Calidad + Pedrería",
  acabado: "Oversize cat-eye",
  color: "Negro",
  colores_preset: ["Negro", "Cristal"],
  genero: "unisex",
  publico: "adulto",
  estilo: "casual",
  tipo_lente: ["monofocal", "blue-cut"],
  imagen_url: "https://cdn/previews/dluxo-dl21001.jpg",
  stock: true,
};

afterEach(() => {
  resetStockCaches();
  vi.unstubAllGlobals();
});

describe("stockFrameFromEntry", () => {
  it("mapea la ficha del stock a la forma de montura del catálogo", () => {
    const frame = stockFrameFromEntry(ENTRY);
    expect(frame).toMatchObject({
      id: "dluxo-dl21001",
      stock: true,
      nombre: "Dluxo DL-21001",
      referencia: "DL-21001",
      marca: "Dluxo",
      modelo: "dluxo-dl21001",
      forma: "cat-eye",
      A_mm: 56,
      B_mm: 44,
      D_mm: 17,
      patilla_mm: 145,
      ancho_total_mm: 142.9,
      talla: "L",
      material: "acetato",
      genero: "unisex",
      estilo: "casual",
      imagen_url: "https://cdn/previews/dluxo-dl21001.jpg",
    });
    expect(frame.tipo_lente).toEqual(["monofocal", "blue-cut"]);
  });

  it("normaliza formas y materiales desconocidos y descarta entradas inválidas", () => {
    expect(stockFrameFromEntry(null)).toBeNull();
    expect(stockFrameFromEntry({})).toBeNull();
    const frame = stockFrameFromEntry({ slug: "x", forma: "rara", material: "otro", talla: "XL" });
    expect(frame.forma).toBe("rectangular");
    expect(frame.material).toBe("acetato");
    expect(frame.talla).toBe("M");
    expect(frame.modelo).toBe("x");
    expect(stockFrameFromEntry({ slug: "m", material: "metal" }).material).toBe("metal");
  });

  it("convierte el JSON ligero en lista de monturas", () => {
    expect(stockFramesFromCatalog(null)).toEqual([]);
    expect(stockFramesFromCatalog({ models: [ENTRY, null] })).toHaveLength(1);
  });
});

describe("mergeCatalogFrames", () => {
  it("antepone las oficiales y omite el stock cuyo modelo ya está representado", () => {
    const official = [{ id: "F53", modelo: "tg-629-pasta", nombre: "TG 629 Pasta" }];
    const stock = [
      { id: "tg-629-pasta", modelo: "tg-629-pasta", stock: true },
      { id: "dluxo-dl21001", modelo: "dluxo-dl21001", stock: true },
    ];
    const merged = mergeCatalogFrames(official, stock);
    expect(merged.map((f) => f.id)).toEqual(["F53", "dluxo-dl21001"]);
    expect(mergeCatalogFrames(null, null)).toEqual([]);
  });
});

describe("enrichFramesWithStock", () => {
  it("inyecta colores_preset y metadatos del stock sin añadir monturas nuevas", () => {
    const backend = [{ id: "dluxo-dl21001", modelo: "dluxo-dl21001", nombre: "Dluxo DL-21001" }];
    const stock = [stockFrameFromEntry(ENTRY), stockFrameFromEntry({ ...ENTRY, slug: "otra" })];
    const enriched = enrichFramesWithStock(backend, stock);
    expect(enriched).toHaveLength(1);
    expect(enriched[0].colores_preset).toEqual(["Negro", "Cristal"]);
  });
});

describe("carga desde R2", () => {
  it("consulta el manifiesto una sola vez y tolera fallos", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ models: { a: {} } }) }));
    vi.stubGlobal("fetch", fetchMock);
    await loadStockManifest();
    await loadStockManifest();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(STOCK_MANIFEST_URL);

    const failing = vi.fn(async () => { throw new Error("offline"); });
    vi.stubGlobal("fetch", failing);
    resetStockCaches();
    await expect(loadStockManifest()).resolves.toEqual({});
  });

  it("consulta el catálogo ligero y devuelve lista vacía si falla", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ count: 1, models: [ENTRY] }) }));
    vi.stubGlobal("fetch", fetchMock);
    const data = await loadStockCatalog();
    expect(data.count).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(STOCK_CATALOG_URL, { cache: "no-cache" });
  });
});
