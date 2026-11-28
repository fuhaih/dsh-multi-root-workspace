/** Rebuild client.js from client-source.js with the shared descriptor factory inlined. */
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync(new URL('./client-source.js', import.meta.url), 'utf8');
const shared = readFileSync(new URL('./remote-definition.js', import.meta.url), 'utf8');
const body = shared
  .replace(/^export function multiRootRemoteDefinition\(\)/m, 'function multiRootRemoteDefinition()')
  .replace(/^export function multiRootHostDefinition\(\)[\s\S]*$/m, '');
if (!source.includes('/* REMOTE_DEFINITION */')) throw new Error('client-source.js is missing the REMOTE_DEFINITION placeholder');
writeFileSync(new URL('./client.js', import.meta.url), source.replace('/* REMOTE_DEFINITION */', body));
console.log('client.js rebuilt');
