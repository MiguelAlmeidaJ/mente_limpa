import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import Redis from 'ioredis';
const ttl = 7 * 24 * 60 * 60;
const hash = (value:string) => createHash('sha256').update(value).digest('hex');
@Injectable()
export class SessionStore implements OnModuleDestroy {
 private readonly redis = new Redis(process.env.REDIS_URL!);
 private key(id:string){return 'session:v2:'+id;}
 async set(id:string,user:string){
  const secret=randomBytes(32).toString('hex');
  await this.redis.hset(this.key(id),'user',user,'refresh',hash(secret));
  await this.redis.expire(this.key(id),ttl);
  return id+'.'+secret;
 }
 async get(id:string){return this.redis.hget(this.key(id),'user');}
 async remove(id:string){await this.redis.del(this.key(id));}
 private parse(token:string){const [id,secret,...rest]=token.split('.');return /^[0-9a-f-]{36}$/.test(id)&&/^[0-9a-f]{64}$/.test(secret)&&!rest.length?{id,secret}:null;}
 async rotate(token:string){
  const parsed=this.parse(token);if(!parsed)return null;
  const next=randomBytes(32).toString('hex');
  const user=await this.redis.eval(
   "local current=redis.call('HGET',KEYS[1],'refresh'); if not current or current~=ARGV[1] then return false end; redis.call('HSET',KEYS[1],'refresh',ARGV[2]); return redis.call('HGET',KEYS[1],'user')",
   1,this.key(parsed.id),hash(parsed.secret),hash(next));
  return typeof user==='string'?{id:parsed.id,user,refreshToken:parsed.id+'.'+next}:null;
 }
 async revokeRefresh(token:string){
  const parsed=this.parse(token);if(!parsed)return;
  await this.redis.eval("if redis.call('HGET',KEYS[1],'refresh')==ARGV[1] then return redis.call('DEL',KEYS[1]) end; return 0",1,this.key(parsed.id),hash(parsed.secret));
 }
 async onModuleDestroy(){await this.redis.quit();}
}
