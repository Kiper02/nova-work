import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';

const backendRoot = resolve(import.meta.dirname, '..');
const emittedDist = join(backendRoot, 'dist');
const sharedModules = join(backendRoot, 'dist', 'packages', 'shared', 'src');
const sharedSpecifier = /(['"])@shared\/([^'"]+)\1/g;
const relativeSpecifier = /(['"])(\.\.?\/[^'"]+)\1/g;
const extensionPattern = /\.(?:[cm]?js|json|node)$/;

async function* javascriptFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* javascriptFiles(path);
    } else if (entry.name.endsWith('.js')) {
      yield path;
    }
  }
}

function withJsExtension(file, specifier) {
  if (extensionPattern.test(specifier) || specifier.includes('?') || specifier.includes('#')) {
    return specifier;
  }
  const target = resolve(dirname(file), specifier);
  if (existsSync(`${target}.js`)) {
    return `${specifier}.js`;
  }
  if (existsSync(join(target, 'index.js'))) {
    return `${specifier}/index.js`;
  }
  return specifier;
}

let rewritten = 0;
let extensionsAdded = 0;
for await (const file of javascriptFiles(emittedDist)) {
  const original = await readFile(file, 'utf8');
  let updated = original.replace(sharedSpecifier, (_match, quote, subpath) => {
    const target = resolve(sharedModules, subpath);
    const path = relative(dirname(file), target).split(sep).join('/');
    return `${quote}${path.startsWith('.') ? path : `./${path}`}${quote}`;
  });
  updated = updated.replace(relativeSpecifier, (match, quote, specifier) => {
    const resolved = withJsExtension(file, specifier);
    if (resolved === specifier) {
      return match;
    }
    extensionsAdded += 1;
    return `${quote}${resolved}${quote}`;
  });
  if (updated !== original) {
    await writeFile(file, updated);
    rewritten += 1;
  }
}

process.stdout.write(
  `resolved @shared imports in ${rewritten} emitted files; added .js extensions in ${extensionsAdded} specifiers\n`,
);
