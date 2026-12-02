const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const root = join(__dirname, '..');
execFileSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build'], {
  cwd: join(root, 'apps/frontend'), stdio: 'inherit', env: { ...process.env, VITE_API_URL: '/api' },
});
