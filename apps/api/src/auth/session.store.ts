import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import Redis from 'ioredis';
const ttl = 7 * 24 * 60 * 60;
const hash = (value:string) => createHash('sha256').update(value).digest('hex');
@Injectable()
export class SessionStore implements OnModuleDestroy {
 private readonly redis = new Redis(process.env.REDIS_URL!);
 private key(id:string){return 'session:v2:'+id;}
 private index(user:string){return 'sessions:index:'+user;}
 async set(id:string,user:string,agent=''){
  const secret=randomBytes(32).toString('hex');
  const now=Date.now();
  await this.redis.eval("redis.call('HSET',KEYS[1],'user',ARGV[1],'refresh',ARGV[2],'createdAt',ARGV[3],'lastSeen',ARGV[3],'agent',ARGV[4]); redis.call('EXPIRE',KEYS[1],ARGV[5]); redis.call('ZREMRANGEBYSCORE',KEYS[2],'-inf',ARGV[3]); redis.call('ZADD',KEYS[2],ARGV[6],ARGV[7]); redis.call('EXPIRE',KEYS[2],ARGV[5]); return 1",2,this.key(id),this.index(user),user,hash(secret),String(now),agent.slice(0,300),String(ttl),String(now+ttl*1000),id);
  return id+'.'+secret;
 }
 async get(id:string){return this.redis.hget(this.key(id),'user');}
 async remove(id:string){const user=await this.get(id);if(user)await this.redis.eval("if redis.call('HGET',KEYS[1],'user')==ARGV[1] then redis.call('DEL',KEYS[1]); redis.call('ZREM',KEYS[2],ARGV[2]); end; return 1",2,this.key(id),this.index(user),user,id);}
 async list(user:string,current:string){
  await this.redis.zremrangebyscore(this.index(user),'-inf',Date.now());
  const ids=await this.redis.zrevrange(this.index(user),0,99);
  if(!ids.includes(current))ids.unshift(current);
  const rows=await Promise.all(ids.map(async id=>{const [owner,agent,createdAt,lastSeen]=await this.redis.hmget(this.key(id),'user','agent','createdAt','lastSeen');if(owner!==user)return null;const remaining=await this.redis.ttl(this.key(id));if(remaining<=0)return null;return {id,current:id===current,agent:agent||'Dispositivo não identificado',createdAt:createdAt?Number(createdAt):null,lastSeen:lastSeen?Number(lastSeen):null,expiresAt:Date.now()+remaining*1000};}));
  return rows.filter(r=>r!==null);
 }
 async revokeOwned(user:string,id:string){return Number(await this.redis.eval("if redis.call('HGET',KEYS[1],'user')~=ARGV[1] then return 0 end; redis.call('DEL',KEYS[1]); redis.call('ZREM',KEYS[2],ARGV[2]); return 1",2,this.key(id),this.index(user),user,id));}
 async revokeOthers(user:string,current:string){
 return Number(await this.redis.eval("local ids=redis.call('ZRANGE',KEYS[1],0,-1); local count=0; for _,id in ipairs(ids) do if id~=ARGV[1] then local k='session:v2:'..id; if redis.call('HGET',k,'user')==ARGV[2] then redis.call('DEL',k); count=count+1 end; redis.call('ZREM',KEYS[1],id) end end; return count",1,this.index(user),current,user));
 }
 private parse(token:string){const [id,secret,...rest]=token.split('.');return /^[0-9a-f-]{36}$/.test(id)&&/^[0-9a-f]{64}$/.test(secret)&&!rest.length?{id,secret}:null;}
 async rotate(token:string){
  const parsed=this.parse(token);if(!parsed)return null;
  const next=randomBytes(32).toString('hex');
  const user=await this.redis.eval(
   "local current=redis.call('HGET',KEYS[1],'refresh'); if not current or current~=ARGV[1] then return false end; redis.call('HSET',KEYS[1],'refresh',ARGV[2],'lastSeen',ARGV[3]); return redis.call('HGET',KEYS[1],'user')",
   1,this.key(parsed.id),hash(parsed.secret),hash(next),String(Date.now()));
  return typeof user==='string'?{id:parsed.id,user,refreshToken:parsed.id+'.'+next}:null;
 }
 async revokeRefresh(token:string){
  const parsed=this.parse(token);if(!parsed)return;
  await this.redis.eval("if redis.call('HGET',KEYS[1],'refresh')==ARGV[1] then return redis.call('DEL',KEYS[1]) end; return 0",1,this.key(parsed.id),hash(parsed.secret));
 }
 async healthy(){return (await this.redis.ping())==='PONG';}
 async onModuleDestroy(){await this.redis.quit();}
}
