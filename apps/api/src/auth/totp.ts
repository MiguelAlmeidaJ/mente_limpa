import {createCipheriv,createDecipheriv,createHmac,createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {ServiceUnavailableException} from '@nestjs/common';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(bytes:Buffer){let bits=0,n=0,out='';for(const b of bytes){n=(n<<8)|b;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(n>>>bits)&31];}}if(bits)out+=alphabet[(n<<(5-bits))&31];return out;}
function key(){const v=process.env.MFA_ENCRYPTION_KEY;if(!v||!/^[a-fA-F0-9]{64}$/.test(v))throw new ServiceUnavailableException('Proteção adicional indisponível');return Buffer.from(v,'hex');}
export function seal(secret:Buffer,userId:string){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv);c.setAAD(Buffer.from(userId));return Buffer.concat([iv,c.update(secret),c.final(),c.getAuthTag()]).toString('base64url');}
export function unseal(value:string,userId:string){const b=Buffer.from(value,'base64url');const d=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAAD(Buffer.from(userId));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()]);}
export function totp(secret:Buffer,step:bigint){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(step);const h=createHmac('sha1',secret).update(counter).digest();return String((h.readUInt32BE(h[h.length-1]&15)&0x7fffffff)%1000000).padStart(6,'0');}
export function match(secret:Buffer,code:string,now=Date.now()){if(!/^\d{6}$/.test(code))return null;const current=BigInt(Math.floor(now/30000));for(const step of [current,current-1n,current+1n])if(step>=0n&&timingSafeEqual(Buffer.from(totp(secret,step)),Buffer.from(code)))return step;return null;}
export function recoveryDigest(code:string){return createHash('sha256').update(code.toUpperCase().replace(/-/g,'')).digest('hex');}
export function recoveryCodes(){return Array.from({length:10},()=>randomBytes(12).toString('hex').toUpperCase().match(/.{6}/g)!.join('-'));}
