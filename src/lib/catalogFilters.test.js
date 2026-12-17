import { describe, expect, it } from "vitest";
import {
  buildCollectionOptions,
  countByProductLine,
  countByShape,
  filterCatalogFrames,
  getArchLabel,
  getColorFamily,
  isCrystalFrame,
  isKidsFrame,
  normalizeCollectionName,
} from "./catalogFilters.js";

const SAMPLE = [
  {
    id: "F53",
    nombre: "TG 629 Pasta",
    referencia: "TG 629 Pasta",
    marca: "TG 629 Pasta",
    forma: "cat-eye",
    arch: "acetate_full",
    material: "acetato",
    frameColor: "cristal",
    color: "Cristal Humo",
    talla: "M",
    publico: "adulto",
  },
  {
    id: "dyd-retro-91712",
    nombre: "DYD Retro 91712",
    referencia: "91712",
    marca: "Retro DYD",
    forma: "cat-eye",
    arch: "rimless",
    material: "metal",
    color: "Oro Rosa",
    talla: "M",
    publico: "adulto",
  },
  {
    id: "bell-tr3001",
    nombre: "Bell TR3001",
    referencia: "TR3001",
    marca: "Bell",
    forma: "cat-eye",
    arch: "clubmaster",
    material: "mixto",
    color: "Negro",
    talla: "L",
    publico: "adulto",
  },
  {
    id: "priss-kids-pk8804",
    nombre: "Priss Kids PK-8804",
    referencia: "PK-8804",
    marca: "Priss Kids",
    forma: "oval",
    arch: "acetate_full",
    material: "acetato",
    frameColor: "cristal",
    color: "Fucsia",
    talla: "S",
    publico: "niña",
  },
  {
    id: "dyd-retro-91382",
    nombre: "DYD Retro 91382",
    referencia: "91382",
    marca: "DYD Retro",
    forma: "hexagonal",
    arch: "metal_full_wire",
    material: "metal",
    color: "Oro Rosa",
    talla: "M",
    publico: "adulto",
  },
];

describe("catalogFilters", () => {
  it("normaliza nombres de colección y clasifica infantil y cristal", () => {
    expect(normalizeCollectionName(SAMPLE[1])).toBe("DYD Retro");
    expect(normalizeCollectionName({ marca: "Fasion Crishell" })).toBe("Fashion Crishell");
    expect(isKidsFrame(SAMPLE[3])).toBe(true);
    expect(isKidsFrame(SAMPLE[0])).toBe(false);
    expect(isCrystalFrame(SAMPLE[0])).toBe(true);
    expect(isCrystalFrame(SAMPLE[2])).toBe(false);
    expect(getArchLabel(SAMPLE[1])).toBe("Al aire (3 piezas)");
    expect(getColorFamily(SAMPLE[1])).toBe("dorado");
    expect(getColorFamily(SAMPLE[0])).toBe("cristal");
  });

  it("calcula conteos reales por línea de producto, forma y colección", () => {
    const lines = countByProductLine(SAMPLE);
    expect(lines.todas).toBe(5);
    expect(lines.al_aire).toBe(1);
    expect(lines.clubmaster).toBe(1);
    expect(lines.cristal).toBe(2);
    expect(lines.infantil).toBe(1);

    const shapes = countByShape(SAMPLE);
    expect(shapes["cat-eye"]).toBe(3);
    expect(shapes.hexagonal).toBe(1);

    const cols = buildCollectionOptions(SAMPLE);
    expect(cols[0]).toMatchObject({ id: "DYD Retro", count: 2 });
  });

  it("filtra combinando línea, forma, colección, material, color, talla, público y texto", () => {
    expect(filterCatalogFrames(SAMPLE, { linea: "al_aire" }).map((f) => f.id)).toEqual(["dyd-retro-91712"]);
    expect(filterCatalogFrames(SAMPLE, { forma: "hexagonal" }).map((f) => f.id)).toEqual(["dyd-retro-91382"]);
    expect(filterCatalogFrames(SAMPLE, { coleccion: "DYD Retro", material: "metal" })).toHaveLength(2);
    expect(filterCatalogFrames(SAMPLE, { publico: "infantil", talla: "S" }).map((f) => f.id)).toEqual(["priss-kids-pk8804"]);
    expect(filterCatalogFrames(SAMPLE, { search: "clubmaster" }).map((f) => f.id)).toEqual(["bell-tr3001"]);
  });

  it("aísla los modelos iniciales bajo el filtro Demo sin mezclarlos con el inventario comercial", () => {
    const withDemo = [
      ...SAMPLE,
      {
        id: "F01",
        demo: true,
        nombre: "Rectangular Ejecutivo",
        marca: "OptiVision",
        forma: "rectangular",
        material: "acetato",
        color: "negro",
        talla: "M",
      },
      {
        id: "F57",
        demo: true,
        nombre: "Rimless Minimalista",
        marca: "OptiVision",
        forma: "rimless",
        material: "metal",
        color: "plata",
        talla: "M",
      },
    ];
    const lines = countByProductLine(withDemo);
    expect(lines.todas).toBe(5);
    expect(lines.demo).toBe(2);
    expect(lines.al_aire).toBe(1);
    expect(filterCatalogFrames(withDemo, { linea: "todas" }).some((f) => f.id === "F01")).toBe(false);
    expect(filterCatalogFrames(withDemo, { linea: "demo" }).map((f) => f.id)).toEqual(["F01", "F57"]);
    expect(filterCatalogFrames(withDemo, { linea: "demo", forma: "rimless" }).map((f) => f.id)).toEqual(["F57"]);
  });
});
