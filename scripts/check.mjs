import assert from 'node:assert/strict';
import {readdir,readFile,stat} from 'node:fs/promises';
import { checkSecurity } from './security-check.mjs';
await checkSecurity();
async function walk(dir){let r=[];for(const e of await readdir(dir,{withFileTypes:true})){let p=dir+'/'+e.name;if(e.isDirectory())r.push(...await walk(p));else r.push(p)}return r}
const files=await walk('dist');for(const file of files)assert((await stat(file)).size<25*1024*1024,`Pages limit: ${file}`);
const html=await readFile('dist/index.html','utf8');assert(html.includes('supragna2k27'));assert(!/<script(?![^>]*src=)[^>]*>\s*[^<\s]/.test(html));
assert(html.includes('http-equiv="Content-Security-Policy"'), 'Production HTML must enforce CSP on static hosts');
const metaPolicy=(html.match(/<meta\b[^>]*http-equiv="Content-Security-Policy"[^>]*>/i)?.[0] ?? '').replace(/&#39;|&#x27;|&apos;/gi,"'");
assert(metaPolicy.includes("style-src-elem 'self'"), 'Inline stylesheet blocks must be denied in production');
assert(metaPolicy.includes("script-src-attr 'none'"), 'Inline script handlers must be denied in production');
const headers=await readFile('dist/_headers','utf8');assert(!headers.includes("'unsafe-eval'"));assert(headers.split('\n').every(l=>l.length<2000));
assert(headers.includes('Content-Security-Policy:'), 'Missing deployment CSP');
const headerPaths=headers.split('\n').filter(l=>l&&!/^\s|#/.test(l));assert.equal(new Set(headerPaths).size,headerPaths.length,'Duplicate Pages header path overrides earlier security headers');
for(const font of ['japanRamen','ShipporiMincho-Regular','AbhayaLibre-ExtraBold','IbarraRealNova-Regular','NoyagiDemo','TheLastShuriken'])assert(files.includes(`dist/fonts/${font}.woff2`));
const src=(await Promise.all((await walk('src')).filter(p=>/\.tsx?$/.test(p)).map(p=>readFile(p,'utf8')))).join('\n');assert(!/fetch\(|axios|localStorage|sessionStorage|useGoogleLogin|useCookies|redirectWithPost/.test(src),'Live backend/auth/storage remains');
assert(!/Delegate Registration Sealed|registration for SUPRAGNA 2K27 has been successfully verified/i.test(src), 'Unverified registrations must never claim verified admission');
console.log('Pages asset limits, CSP, canonical, local original fonts and absence of backend/auth/storage verified.');
