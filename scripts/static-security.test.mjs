import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { META_CSP, RESPONSE_CSP } from '../src/security/policy.ts';

const directives = value => Object.fromEntries(value.split(';').map(part=>part.trim().split(/\s+/)).filter(parts=>parts[0]).map(([name,...sources])=>[name,sources]));

test('CSP blocks executable inline code and inline stylesheet blocks, limiting the styling exception to attributes',()=>{
  const policy=directives(META_CSP);
  assert.deepEqual(policy['style-src'],["'self'"]);
  assert.deepEqual(policy['style-src-elem'],["'self'"]);
  assert.deepEqual(policy['style-src-attr'],["'unsafe-inline'"]);
  assert.deepEqual(policy['script-src-attr'],["'none'"]);
  assert.deepEqual(policy['connect-src'],["'self'", 'blob:'], 'Embedded GLB images need blob reads, without external network destinations');
  assert(!policy['script-src'].includes("'unsafe-inline'"));
  assert(!policy['script-src'].includes("'unsafe-eval'"));
  assert(policy['script-src'].includes("'wasm-unsafe-eval'"), 'Only the local mesh decoder needs WebAssembly compilation');
  assert(!policy['frame-ancestors'],'Do not put unsupported response-only directives in a meta policy.');
  assert.deepEqual(directives(RESPONSE_CSP)['frame-ancestors'],["'none'"]);
});

test('Cloudflare and Apache use the same policy as the static HTML, with frame protection added as a header',async()=>{
  const headers=await readFile('public/_headers','utf8');
  const apache=await readFile('public/.htaccess','utf8');
  assert(headers.includes(`Content-Security-Policy: ${RESPONSE_CSP}`));
  assert(apache.includes(`Header set Content-Security-Policy "${RESPONSE_CSP}"`));
  for(const name of ['X-Frame-Options','Strict-Transport-Security','X-Content-Type-Options','Permissions-Policy']) {
    assert(headers.includes(`${name}:`)); assert(apache.includes(`Header set ${name} `));
  }
});

test('the obsolete registration flow and false verification copy cannot return',async()=>{
  assert(!existsSync('src/RegisterPage.tsx'));
  assert(!existsSync('src/components/RegistrationBackground.tsx'));
  async function inspect(dir){
    for(const entry of await readdir(dir,{withFileTypes:true})){
      const path=`${dir}/${entry.name}`;
      if(entry.isDirectory())await inspect(path);
      else if(path.endsWith('.tsx'))assert(!/Delegate Registration Sealed|registration for SUPRAGNA 2K27 has been successfully verified/i.test(await readFile(path,'utf8')),path);
    }
  }
  await inspect('src');
});
