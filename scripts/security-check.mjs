import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Report locations and rule names only; never print a matched credential.
export function secretIssues(text) {
  const rules = [
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
    ['Stripe secret key', /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/],
    ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
    ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/],
    ['private credential assignment', /["']?(?:[\w]*_)?(?:key_secret|secret_key|webhook_secret|api_secret|client_secret|private_key)["']?\s*[:=]\s*["'][^"'\r\n]{12,}["']/i],
    ['secret exposed through VITE_', /\bVITE_[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE|TOKEN|API_KEY|ACCESS_KEY)[A-Z0-9_]*\b/],
  ];
  return rules.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

export function privateAsset(file) {
  return /(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|\.secrets|\.git)(?:\/|$)/i.test(file)
    || /\.(?:pem|key|p12|pfx|map)$/i.test(file);
}

async function filesIn(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const files = [];
  for (const entry of entries) {
    const file = `${dir}/${entry.name}`;
    if (entry.isSymbolicLink()) throw new Error(`Security check: symbolic link is not allowed in ${file}`);
    if (entry.isDirectory()) files.push(...await filesIn(file));
    else files.push(file);
  }
  return files;
}

export async function checkSecurity() {
  const issues = [];
  for (const dir of ['src', 'public', 'dist']) {
    for (const file of await filesIn(dir)) {
      if (privateAsset(file)) issues.push(`${file}: private file or source map`);
      if (/\.(?:[cm]?[jt]sx?|jsonc?|html|css|svg|txt|ya?ml)$/i.test(file) || privateAsset(file)) {
        for (const issue of secretIssues(await readFile(file, 'utf8'))) issues.push(`${file}: ${issue}`);
      }
    }
  }
  // Vite exposes these variables even when their source .env file is ignored by Git.
  for (const entry of await readdir('.')) {
    if (/^\.env(?:\.|$)/.test(entry)) {
      for (const issue of secretIssues(await readFile(entry, 'utf8'))) issues.push(`${entry}: ${issue}`);
    }
  }
  for (const name of Object.keys(process.env)) {
    if (secretIssues(name).length) issues.push(`environment variable ${name}: unsafe client variable name`);
  }
  if (issues.length) throw new Error(`Security check blocked the build:\n${issues.join('\n')}`);
  console.log('Secret exposure checks passed for source, public assets, environment names and built files.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await checkSecurity();
}
