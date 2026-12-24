/**
 * Post-build step: rewrites extensionless relative import specifiers in the
 * emitted `dist/` output to explicit `.js` specifiers.
 *
 * Why: the SDK source uses bundler-style imports (no file extensions), which
 * is what consumers like Next.js/webpack expect when compiling the sources
 * directly. Plain Node ESM, however, requires explicit extensions — so the
 * published package must contain them. Running this after `tsc` keeps both
 * worlds working without any consumer-side configuration.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const distDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (full.endsWith('.js') || full.endsWith('.d.ts')) yield full;
  }
}

function resolveSpecifier(spec, fromFile) {
  if (!spec.startsWith('./') && !spec.startsWith('../')) return spec;
  if (/\.[a-z]+$/.test(spec)) return spec; // already has an extension
  const base = resolve(dirname(fromFile), spec);
  if (existsSync(`${base}.js`)) return `${spec}.js`;
  if (existsSync(join(base, 'index.js'))) return `${spec}/index.js`;
  return spec;
}

const importPattern = /(from\s+|import\s*|import\()(['"])(\.{1,2}\/[^'"]+)\2/g;

let rewritten = 0;
for (const file of walk(distDir)) {
  const source = readFileSync(file, 'utf8');
  const fixed = source.replace(importPattern, (match, keyword, quote, spec) => {
    return `${keyword}${quote}${resolveSpecifier(spec, file)}${quote}`;
  });
  if (fixed !== source) {
    writeFileSync(file, fixed);
    rewritten++;
  }
}
console.log(`fix-dist-imports: rewrote imports in ${rewritten} file(s)`);
