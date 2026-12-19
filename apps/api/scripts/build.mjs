import { mkdir, readdir, rm, writeFile, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from '@swc/core';

// Production build (ADR-0012): SWC compiles apps/api/src and the workspace packages' src to plain
// ESM under apps/api/dist, mirroring the repo layout. SWC emits decorator metadata (Nest DI) and
// `resolveFully` writes explicit .js extensions, so Node runs the output without a loader.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = join(ROOT, 'apps/api/dist');
const PACKAGES = ['comparison-engine', 'contracts', 'fare-calculator', 'provider-sdk'];
const SOURCE_DIRS = ['apps/api/src', ...PACKAGES.map((p) => `packages/${p}/src`)];

const paths = Object.fromEntries(
  PACKAGES.map((p) => [`@fahr24/${p}`, [`packages/${p}/src/index.ts`]]),
);

const swcOptions = (filename) => ({
  filename,
  jsc: {
    parser: { syntax: 'typescript', decorators: true },
    transform: { legacyDecorator: true, decoratorMetadata: true },
    target: 'es2022',
    baseUrl: ROOT,
    paths,
  },
  module: { type: 'es6', resolveFully: true },
  sourceMaps: false,
});

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.ts$/.test(entry.name) && !/\.(test|d)\.ts$/.test(entry.name)) yield full;
  }
}

async function compileFile(file) {
  const { code } = await transform(await readFile(file, 'utf8'), swcOptions(file));
  const target = join(OUT, relative(ROOT, file)).replace(/\.ts$/, '.js');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, code);
}

await rm(OUT, { recursive: true, force: true });
for (const dir of SOURCE_DIRS) {
  for await (const file of walk(join(ROOT, dir))) await compileFile(file);
}
// dist/ sits under the "type": "module" package, so .js files are ESM already.
console.log('built', relative(ROOT, OUT));
