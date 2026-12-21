/**
 * Text shaping for receipts (owner decision 2026-12-20: harfbuzzjs + pdf-lib). HarfBuzz is the
 * shaping engine browsers use, so Devanagari conjuncts, matras and reph come out right. Each
 * line is turned into one SVG path in PDF points (y grows downwards, as pdf-lib's drawSvgPath
 * expects), so the PDF needs no embedded font: the glyph outlines are drawn exactly.
 */
import * as hb from "harfbuzzjs";

export type Shaper = {
  /** Width of a line in points at `size`. */
  width(text: string, size: number): number;
  /** The line as an SVG path in points, origin at the baseline start, y down. */
  path(text: string, size: number): string;
};

type Shaped = { gids: number[]; pos: { xAdvance: number; xOffset: number; yOffset: number }[]; advance: number };

export function createShaper(fontBytes: Uint8Array): Shaper {
  const face = new hb.Face(new hb.Blob(fontBytes));
  const font = new hb.Font(face);
  const upem = face.upem;
  const glyphPaths = new Map<number, string>();

  const shape = (text: string): Shaped => {
    const buf = new hb.Buffer();
    buf.addText(text);
    buf.guessSegmentProperties();
    hb.shape(font, buf);
    const infos = buf.getGlyphInfos();
    const pos = buf.getGlyphPositions();
    const gids = infos.map((g) => g.codepoint);
    return { gids, pos, advance: pos.reduce((s, p) => s + p.xAdvance, 0) };
  };

  const glyph = (gid: number) => {
    let p = glyphPaths.get(gid);
    if (p === undefined) {
      p = font.glyphToPath(gid);
      glyphPaths.set(gid, p);
    }
    return p;
  };

  return {
    width(text, size) {
      return (shape(text).advance * size) / upem;
    },
    path(text, size) {
      const k = size / upem;
      const s = shape(text);
      let x = 0;
      const parts: string[] = [];
      s.gids.forEach((gid, i) => {
        const ox = x + s.pos[i].xOffset;
        const oy = s.pos[i].yOffset;
        let n = 0;
        // Font units, y up → points, y down; coordinates come in x,y pairs.
        const d = glyph(gid).replace(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi, (v) => {
          const val = Number(v);
          const out = n++ % 2 === 0 ? (val + ox) * k : -(val + oy) * k;
          return String(Math.round(out * 100) / 100);
        });
        if (d) parts.push(d);
        x += s.pos[i].xAdvance;
      });
      return parts.join(" ");
    },
  };
}
