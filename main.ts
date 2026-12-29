import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inputDir).find((entry) => entry.endsWith(".in")) as string;
const data = readFileSync(join(inputDir, name));

if (data.length === 0) {
  writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), data);
} else {
  // Byte-level scan: only 0x0A ends a line, so CR, NUL, BOM (EF BB BF)
  // and every multi-byte character stay inside their line untouched.
  let capacity = 1024;
  let starts = new Uint32Array(capacity);
  let count = 0;
  starts[count++] = 0;
  let pos = 0;
  while (true) {
    pos = data.indexOf(10, pos);
    if (pos === -1) break;
    if (pos + 1 < data.length) {
      if (count === capacity) {
        capacity *= 2;
        const grown = new Uint32Array(capacity);
        grown.set(starts);
        starts = grown;
      }
      starts[count++] = pos + 1;
    }
    pos++;
  }

  const endsWithNewline = data[data.length - 1] === 10;
  const out = Buffer.alloc(data.length + (endsWithNewline ? 0 : 1));
  let offset = 0;
  for (let i = count - 1; i >= 0; i--) {
    const start = starts[i];
    const end =
      i + 1 < count
        ? starts[i + 1] - 1
        : endsWithNewline
          ? data.length - 1
          : data.length;
    if (end > start) {
      data.copy(out, offset, start, end);
      offset += end - start;
    }
    out[offset++] = 10;
  }
  writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), out);
}
