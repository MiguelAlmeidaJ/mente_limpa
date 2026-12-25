import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
@Injectable()
export class SessionStore implements OnModuleDestroy {
 private readonly redis = new Redis(process.env.REDIS_URL!);
 async set(id:string,user:string){await this.redis.set('session:'+id,user,'EX',3600);}
 async get(id:string){return this.redis.get('session:'+id);}
 async remove(id:string){await this.redis.del('session:'+id);}
 async onModuleDestroy(){await this.redis.quit();}
}
