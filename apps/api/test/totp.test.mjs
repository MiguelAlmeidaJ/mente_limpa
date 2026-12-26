import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {totp,match,base32,seal,unseal,recoveryCodes,recoveryDigest}=require('../dist/auth/totp.js');
test('TOTP RFC 6238 SHA1 truncated to six digits',()=>{const secret=Buffer.from('12345678901234567890');assert.equal(totp(secret,1n),'287082');assert.equal(match(secret,'287082',59000),1n);assert.equal(match(secret,'287082',180000),null);assert.equal(base32(Buffer.from('foo')),'MZXW6');});
test('encrypted secret bound to account and recovery codes unique',()=>{const secret=Buffer.alloc(20,7);const s=seal(secret,'a');assert.deepEqual(unseal(s,'a'),secret);assert.throws(()=>unseal(s,'b'));const codes=recoveryCodes();assert.equal(new Set(codes.map(recoveryDigest)).size,10);});
