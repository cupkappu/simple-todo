// Node's built-in test runner loads the app's TypeScript directly. This hook
// fills two gaps Node's ESM resolver leaves: extensionless relative imports
// (the codebase writes them for Next's bundler) and Next's package subpaths
// (`next/headers`, `next/server`), which Node cannot resolve without an
// exports map.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';

// Next's async storage shims read this from the global at module-load time.
globalThis.AsyncLocalStorage ??= AsyncLocalStorage;

const NEXT_ENTRY = {
  'next/headers': 'headers.js',
  'next/server': 'server.js',
};

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (NEXT_ENTRY[specifier]) {
      return {
        url: new URL(`../node_modules/next/${NEXT_ENTRY[specifier]}`, import.meta.url).href,
        shortCircuit: true,
      };
    }
    if (specifier.startsWith('@/')) {
      const base = new URL(`../src/${specifier.slice(2)}`, import.meta.url);
      for (const ext of ['', '.ts', '.tsx', '.js']) {
        const url = new URL(base.href + ext);
        if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
      }
    }
    if (specifier.startsWith('.') && context.parentURL && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      for (const ext of ['.ts', '.tsx', '.js']) {
        const url = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(url))) return { url: url.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});
