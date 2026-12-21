// Generador PDF 1.4 sin dependencias para descargar un montaje JPEG como archivo
// .pdf real directamente en el navegador (sin window.open ni bloqueo de popups).

const A4_W = 595.28;
const A4_H = 841.89;
const MARGIN = 44;

const WINANSI_MAP = {
  "–": 0x96,
  "—": 0x97,
  "•": 0x95,
  "·": 0xb7,
  "□": 0x20,
  "×": 0xd7,
  "“": 0x93,
  "”": 0x94,
  "‘": 0x91,
  "’": 0x92,
  "…": 0x85,
};

/** Escapa texto para cadenas literales PDF con codificación WinAnsi. */
function pdfTextLiteral(text) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  let out = "(";
  for (const ch of s) {
    let code = WINANSI_MAP[ch] ?? ch.codePointAt(0) ?? 0x3f;
    if (code > 0xff) code = 0x3f;
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += "\\" + String.fromCharCode(code);
    } else if (code >= 0x20 && code <= 0x7e) {
      out += String.fromCharCode(code);
    } else {
      out += "\\" + code.toString(8).padStart(3, "0");
    }
  }
  return out + ")";
}

/** Convierte un data URL `image/jpeg` en bytes crudos `Uint8Array`. */
function jpegBytesFromDataUrl(dataUrl) {
  const idx = String(dataUrl || "").indexOf(",");
  if (idx < 0 || !String(dataUrl).startsWith("data:image/jpeg")) {
    throw new Error("El montaje debe ser una imagen JPEG válida.");
  }
  const b64 = dataUrl.slice(idx + 1);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/** Estima el ancho de una cadena Helvetica en puntos para centrarla. */
function approxTextWidth(text, fontSize) {
  return String(text ?? "").length * fontSize * 0.48;
}

/**
 * Construye un archivo PDF A4 válido con cabecera de marca, montaje JPEG
 * embebido conservando su proporción y pie descriptivo de la montura.
 *
 * @param {{
 *   dataUrl: string,
 *   width: number,
 *   height: number,
 *   title?: string,
 *   subtitle?: string,
 *   dateStr?: string,
 * }} opts
 * @returns {Blob}
 */
export function buildMontagePdfBlob({
  dataUrl,
  width,
  height,
  title = "Montaje 3D",
  subtitle = "",
  dateStr = "",
}) {
  const jpeg = jpegBytesFromDataUrl(dataUrl);
  const imgWpx = Math.max(1, Math.round(Number(width) || 1));
  const imgHpx = Math.max(1, Math.round(Number(height) || 1));

  // Área útil para la imagen (debajo de la cabecera y encima del pie).
  const headerTop = A4_H - MARGIN;
  const lineY = headerTop - 30;
  const footerTop = MARGIN + 72;
  const maxW = A4_W - MARGIN * 2;
  const maxH = lineY - 24 - footerTop;
  const scale = Math.min(maxW / imgWpx, maxH / imgHpx);
  const drawW = imgWpx * scale;
  const drawH = imgHpx * scale;
  const drawX = (A4_W - drawW) / 2;
  const drawY = footerTop + (maxH - drawH) / 2;

  const brand = "Grupo Prisma Visión · Montaje 3D";
  const capTitle = String(title || "Montaje 3D");
  const capSub = String(subtitle || "");
  const capNote = "Simulación virtual orientativa · Óptica Grupo Prisma Visión";

  const titleX = Math.max(MARGIN, (A4_W - approxTextWidth(capTitle, 13)) / 2);
  const subX = Math.max(MARGIN, (A4_W - approxTextWidth(capSub, 9.5)) / 2);
  const noteX = Math.max(MARGIN, (A4_W - approxTextWidth(capNote, 8)) / 2);
  const dateX = Math.max(MARGIN, A4_W - MARGIN - approxTextWidth(dateStr, 9));

  const lines = [
    // Cabecera
    "0.043 0.165 0.239 rg",
    `BT /F2 15 Tf ${MARGIN.toFixed(2)} ${(headerTop - 16).toFixed(2)} Td ${pdfTextLiteral(brand)} Tj ET`,
  ];
  if (dateStr) {
    lines.push(
      "0.35 0.42 0.49 rg",
      `BT /F1 9 Tf ${dateX.toFixed(2)} ${(headerTop - 15).toFixed(2)} Td ${pdfTextLiteral(dateStr)} Tj ET`,
    );
  }
  lines.push(
    // Línea divisoria bajo cabecera
    "0.059 0.435 0.612 RG 1.8 w",
    `${MARGIN.toFixed(2)} ${lineY.toFixed(2)} m ${(A4_W - MARGIN).toFixed(2)} ${lineY.toFixed(2)} l S`,
    // Imagen JPEG con marco sutil
    "q",
    `${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${drawX.toFixed(2)} ${drawY.toFixed(2)} cm`,
    "/Im1 Do",
    "Q",
    "0.80 0.84 0.88 RG 0.8 w",
    `${drawX.toFixed(2)} ${drawY.toFixed(2)} ${drawW.toFixed(2)} ${drawH.toFixed(2)} re S`,
    // Pie descriptivo
    "0.043 0.165 0.239 rg",
    `BT /F2 13 Tf ${titleX.toFixed(2)} ${(MARGIN + 46).toFixed(2)} Td ${pdfTextLiteral(capTitle)} Tj ET`,
  );
  if (capSub) {
    lines.push(
      "0.31 0.37 0.45 rg",
      `BT /F1 9.5 Tf ${subX.toFixed(2)} ${(MARGIN + 30).toFixed(2)} Td ${pdfTextLiteral(capSub)} Tj ET`,
    );
  }
  lines.push(
    "0.50 0.56 0.63 rg",
    `BT /F1 8 Tf ${noteX.toFixed(2)} ${(MARGIN + 8).toFixed(2)} Td ${pdfTextLiteral(capNote)} Tj ET`,
  );

  const enc = new TextEncoder();
  const contentBytes = enc.encode(lines.join("\n") + "\n");

  /** @type {BlobPart[]} */
  const chunks = [];
  let offset = 0;
  const push = (part) => {
    const b = typeof part === "string" ? enc.encode(part) : part;
    chunks.push(/** @type {BlobPart} */ (b));
    offset += b.length;
  };

  push("%PDF-1.4\n");
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const offsets = [0];

  // 1: Catalog
  offsets.push(offset);
  push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  offsets.push(offset);
  push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page
  offsets.push(offset);
  push(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] `
    + "/Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Im1 6 0 R >> >> "
    + "/Contents 7 0 R >>\nendobj\n",
  );

  // 4: Helvetica
  offsets.push(offset);
  push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n");

  // 5: Helvetica-Bold
  offsets.push(offset);
  push("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n");

  // 6: JPEG Image XObject
  offsets.push(offset);
  push(
    `6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWpx} /Height ${imgHpx} `
    + `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push("\nendstream\nendobj\n");

  // 7: Page content stream
  offsets.push(offset);
  push(`7 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  push(contentBytes);
  push("endstream\nendobj\n");

  // XRef table
  const xrefPos = offset;
  push(`xref\n0 ${offsets.length}\n`);
  push("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    push(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
  }
  push(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`,
  );

  return new Blob(chunks, { type: "application/pdf" });
}
