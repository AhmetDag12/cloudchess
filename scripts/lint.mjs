import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const LEGACY_ADMIN = ['CC', 'HF9Z', '3FVW'].join('-');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.wrangler',
  'dist',
  'models',
  'ort',
  'stockfish',
  'puzzles',
  'pieces',
]);

const TEXT_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.html',
  '.css',
  '.toml',
  '.md',
  '.yml',
  '.yaml',
  '.sh',
]);

async function walkFiles(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full)));
    } else if (
      entry.isFile() &&
      (TEXT_EXTS.has(path.extname(entry.name)) || entry.name === '_headers')
    ) {
      if (entry.name === 'openings.json' || entry.name === 'package-lock.json') continue;
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const errors = [];
  const root = process.cwd();
  const files = await walkFiles(root);

  for (const file of files) {
    const rel = path.relative(root, file);
    const content = await fs.readFile(file, 'utf8');

    if (content.includes(LEGACY_ADMIN)) {
      errors.push(`Leaked legacy admin code found in ${rel}`);
    }

    if (rel.startsWith(`worker${path.sep}src${path.sep}`) && content.includes('getUserByToken')) {
      errors.push(`Forbidden getUserByToken reference found in ${rel}`);
    }

    if (
      (rel.startsWith(`shared${path.sep}`) ||
        rel.startsWith(`worker${path.sep}src${path.sep}`) ||
        rel.startsWith(`web${path.sep}src${path.sep}`)) &&
      /\bthinkMs\b/.test(content)
    ) {
      errors.push(`Client thinkMs reference found in ${rel}`);
    }

    if (rel.startsWith(`web${path.sep}src${path.sep}`)) {
      if (/\?(?:token|ticket|authToken)=/.test(content)) {
        errors.push(`URL query secret found in ${rel}`);
      }
      if (/\.(?:set|append)\(\s*['"](?:token|ticket|authToken)['"]/.test(content)) {
        errors.push(`URLSearchParams secret construction found in ${rel}`);
      }
    }

    if (
      rel === path.join('web', 'index.html') ||
      rel === path.join('web', 'vite.config.ts') ||
      rel === path.join('web', 'public', '_headers') ||
      rel.startsWith(`web${path.sep}src${path.sep}`) ||
      rel.startsWith(`functions${path.sep}`)
    ) {
      if (content.includes('workers.dev')) {
        errors.push(`Personal workers.dev reference found in ${rel}`);
      }
    }
  }

  // Check worker/wrangler.toml for uncommented ADMIN_ACCOUNT_CODES
  const wranglerToml = await fs.readFile(path.join(root, 'worker/wrangler.toml'), 'utf8');
  for (const [idx, line] of wranglerToml.split(/\r?\n/).entries()) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.includes('ADMIN_ACCOUNT_CODES')) {
      errors.push(`Uncommented ADMIN_ACCOUNT_CODES in worker/wrangler.toml:${idx + 1}`);
    }
  }

  // Verify web/index.html inline script hash & strict CSP in web/public/_headers
  const indexHtml = await fs.readFile(path.join(root, 'web/index.html'), 'utf8');
  const scriptMatch = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  if (!scriptMatch) {
    errors.push('Could not find inline theme <script> block in web/index.html');
  } else {
    const hash = crypto.createHash('sha256').update(scriptMatch[1], 'utf8').digest('base64');
    const headersText = await fs.readFile(path.join(root, 'web/public/_headers'), 'utf8');

    const requiredHeaders = [
      `Content-Security-Policy:`,
      `'sha256-${hash}'`,
      `'wasm-unsafe-eval'`,
      `frame-ancestors 'none'`,
      `X-Frame-Options: DENY`,
      `X-Content-Type-Options: nosniff`,
      `Referrer-Policy:`,
      `Permissions-Policy:`,
    ];
    for (const req of requiredHeaders) {
      if (!headersText.includes(req)) {
        errors.push(`Missing required security directive "${req}" in web/public/_headers`);
      }
    }

    const cspLine = headersText
      .split(/\r?\n/)
      .find((l) => l.trim().startsWith('Content-Security-Policy:'));
    if (!cspLine) {
      errors.push('Content-Security-Policy line not found in web/public/_headers');
    } else {
      const scriptSrcMatch = cspLine.match(/script-src([^;]+)/);
      if (!scriptSrcMatch) {
        errors.push('Missing script-src directive in Content-Security-Policy');
      } else {
        const scriptSrc = scriptSrcMatch[1];
        if (scriptSrc.includes("'unsafe-inline'") || scriptSrc.includes("'unsafe-eval'")) {
          errors.push("CSP script-src must not allow 'unsafe-inline' or 'unsafe-eval'");
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error('Lint check failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }

  console.log(`Lint OK (${files.length} files scanned, CSP hash and security policies verified).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
