import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssPath = path.join(root, 'web/src/index.css');
const css = fs.readFileSync(cssPath, 'utf8');

function extractVars(block) {
  const vars = {};
  for (const match of block.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) {
    vars[match[1]] = match[2];
  }
  return vars;
}

function findBlockWithToken(cssText, headerRegex, token) {
  const flags = headerRegex.flags.includes('g') ? headerRegex.flags : headerRegex.flags + 'g';
  const re = new RegExp(headerRegex.source, flags);
  let m;
  while ((m = re.exec(cssText)) !== null) {
    const start = m.index + m[0].length;
    let depth = 1;
    let i = start;
    while (i < cssText.length && depth > 0) {
      if (cssText[i] === '{') depth++;
      else if (cssText[i] === '}') depth--;
      i++;
    }
    const body = cssText.slice(start, i - 1);
    if (body.includes(token)) return body;
  }
  throw new Error(`Block containing ${token} not found for ${headerRegex}`);
}

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const light = extractVars(findBlockWithToken(css, /(?:^|\n):root\s*\{/, '--zemin'));
const dark = extractVars(findBlockWithToken(css, /\[data-tema='koyu'\]\s*\{/, '--zemin'));

const checks = [
  ['metin', 'zemin', 4.5],
  ['metin', 'yuzey', 4.5],
  ['metin-soluk', 'yuzey', 4.5],
  ['metin-soluk', 'yuzey-2', 4.5],
  ['ana-ustu', 'ana', 4.5],
  ['ink-green', 'yuzey', 4.5],
  ['ink-gold', 'yuzey', 4.5],
  ['ink-red', 'yuzey', 4.5],
  ['tehlike-ustu', 'tehlike', 4.5],
  ['bilgi', 'yuzey', 4.5],
  ['ink-gold', 'zemin', 3.0],
];

const failures = [];
for (const [themeName, tokens] of [
  ['light', light],
  ['dark', dark],
]) {
  console.log(`[contrast] ${themeName}`);
  for (const [fg, bg, min] of checks) {
    if (!tokens[fg] || !tokens[bg]) {
      failures.push(`${themeName}: missing token --${fg} or --${bg}`);
      continue;
    }
    const ratio = contrastRatio(tokens[fg], tokens[bg]);
    const ok = ratio >= min;
    console.log(
      `  ${ok ? 'ok' : 'FAIL'} ${fg}/${bg}: ${ratio.toFixed(2)}:1 (min ${min}:1)`,
    );
    if (!ok) {
      failures.push(
        `${themeName} ${fg} (${tokens[fg]}) on ${bg} (${tokens[bg]}) = ${ratio.toFixed(2)}:1 < ${min}:1`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error('\nContrast check failed:');
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('contrast check passed.');
