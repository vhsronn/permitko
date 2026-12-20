// Runs the browser tests in order against a fresh local Supabase.
// Prerequisites and usage: tests/e2e/README.md
const { execSync } = require('child_process');
const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
run('npx supabase db reset');
fetch('http://127.0.0.1:54324/api/v1/messages', { method: 'DELETE' }).then(() => {
  let failed = false;
  for (const suite of ['auth', 'business', 'application', 'review', 'notifications', 'payments', 'admin', 'system']) {
    console.log(`\n== ${suite}`);
    try { run(`node tests/e2e/${suite}.cjs`); } catch { failed = true; }
  }
  process.exit(failed ? 1 : 0);
});
