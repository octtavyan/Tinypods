import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
// Never allow this entrypoint on the isolated preview branch or without real configuration.
assert.equal(process.env.CF_PAGES,'1');
assert.equal(process.env.CF_PAGES_BRANCH,'tinypods/production');
assert.equal(process.env.TINYPODS_RELEASE_APPROVED,'true');
const endpoint=new URL(process.env.VITE_ENQUIRY_ENDPOINT || '');
assert.equal(endpoint.protocol,'https:');
assert.match(endpoint.hostname,/^tinypods-enquiry\.[a-z0-9-]+\.workers\.dev$/);
assert.equal(endpoint.pathname,'/api/enquiry');
assert.equal(endpoint.search,''); assert.equal(endpoint.hash,'');
assert.match(process.env.VITE_TURNSTILE_SITE_KEY || '',/^0x[\w-]{15,}$/);
assert.ok(!process.env.VITE_TURNSTILE_SITE_KEY.startsWith('0x00000000000000000000'));
const result=spawnSync('pnpm',['build'],{stdio:'inherit',env:{...process.env,VITE_ADS_ENABLED:'false',VITE_CHATGPT_PIXEL_ID:''}});
assert.equal(result.status,0);
for(const f of readdirSync('dist/assets').filter(x=>x.endsWith('.js'))){
 const s=readFileSync('dist/assets/'+f,'utf8');
 assert.ok(!/https:\/\/[a-z0-9]+\.supabase\.co/.test(s),'Production Supabase URL in bundle');
 assert.ok(!s.includes('make-server-c6f59878'),'Legacy Edge function in bundle');
 assert.ok(!s.includes('TINYPODS TEST ONLY'),'Mock bundled in production');
}
for(const f of ['index.html','robots.txt','sitemap.xml','llms.txt'])assert.ok(existsSync('dist/'+f),f);
assert.ok(!readFileSync('dist/robots.txt','utf8').includes('Disallow: /\n'));
const csp=["default-src 'self'","connect-src 'self' "+endpoint.origin+" https://challenges.cloudflare.com","script-src 'self' https://challenges.cloudflare.com","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","img-src 'self' data: blob: https://res.cloudinary.com","font-src 'self' data: https://fonts.gstatic.com","media-src 'self' blob: https://res.cloudinary.com","object-src 'none'","frame-src https://maps.google.com https://www.google.com https://challenges.cloudflare.com","frame-ancestors 'none'","form-action 'none'","base-uri 'self'"].join('; ');
writeFileSync('dist/_headers','/*\n  Content-Security-Policy: '+csp+'\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n');
console.log('PASS production build: no preview mock, no Supabase, no ads; real endpoint configuration required');
