import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outFile = path.resolve('node_modules/.tmp-frontend-tests.cjs');

await build({
  entryPoints: ['tests/frontend.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: outFile,
  external: ['node:*'],
  define: {
    'import.meta.env': '{}',
    'import.meta.env.VITE_API_BASE_URL': '"/api/v1"',
  },
});

const result = spawnSync(process.execPath, ['--test', outFile], {
  stdio: 'inherit',
});

try {
  fs.unlinkSync(outFile);
} catch {
  // Ignore cleanup errors
}

process.exit(result.status ?? 1);
