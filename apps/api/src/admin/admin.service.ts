import {queueStats} from '../jobs/queues';
import {snapshot} from '../telemetry';
import {Injectable,ForbiddenException,NotFoundException,BadRequestException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {PrismaService} from '../prisma.service';
import {SessionStore} from '../auth/session.store';
@Injectable()
export class AdminService{
 constructor(private db:PrismaService,private sessions:SessionStore){}
 private async authorize(db:Prisma.TransactionClient,id:string,admin=false,lock=false){
 if(lock)await db.$queryRaw `SELECT id FROM "User" WHERE id=${id} FOR UPDATE`;
 const u=await db.user.findUnique({where:{id},select:{platformRole:true,suspendedAt:true}});
 if(!u||u.suspendedAt||u.platformRole==='USER'||admin&&u.platformRole!=='ADMIN')throw new ForbiddenException('Acesso administrativo restrito');
 }
 async overview(id:string){await this.authorize(this.db,id);const [users,groups,tasks,pending]=await Promise.all([this.db.user.count(),this.db.group.count(),this.db.task.count(),this.db.thoughtReport.count({where:{status:'PENDING'}})]);return {users,groups,tasks,pending};}
 async users(id:string,offset:number){await this.authorize(this.db,id,true);const rows=await this.db.user.findMany({select:{id:true,name:true,username:true,platformRole:true,suspendedAt:true,createdAt:true},orderBy:[{createdAt:'desc'},{id:'desc'}],skip:offset,take:31});return {items:rows.slice(0,30),next:rows.length>30?offset+30:null};}
 async suspend(id:string,target:string,suspend:boolean,reason:string){if(id===target)throw new BadRequestException('Não é possível alterar a própria conta');return this.db.$transaction(async tx=>{
 await this.authorize(tx,id,true,true);
 const changed=await tx.user.updateMany({where:{id:target,platformRole:'USER',suspendedAt:suspend?null:{not:null}},data:{suspendedAt:suspend?new Date():null,sessionVersion:{increment:1}}});
 if(!changed.count)throw new NotFoundException('Conta comum não encontrada ou estado inalterado');
 await tx.adminAction.create({data:{actorId:id,action:suspend?'USER_SUSPENDED':'USER_RESTORED',targetId:target,reason}});return {ok:true};
 });}
 async reports(id:string,offset:number){await this.authorize(this.db,id);const rows=await this.db.thoughtReport.findMany({where:{status:'PENDING'},select:{id:true,reason:true,createdAt:true,thought:{select:{id:true,body:true,audience:true,author:{select:{name:true}}}}},orderBy:[{createdAt:'asc'},{id:'asc'}],skip:offset,take:31});return {items:rows.slice(0,30),next:rows.length>30?offset+30:null};}
 async review(id:string,target:string,decision:'DISMISSED'|'UPHELD',reason:string){return this.db.$transaction(async tx=>{await this.authorize(tx,id,false,true);const result=await tx.thoughtReport.updateMany({where:{id:target,status:'PENDING'},data:{status:decision,reviewedAt:new Date()}});if(!result.count)throw new NotFoundException('Denúncia pendente não encontrada');await tx.adminAction.create({data:{actorId:id,action:'REPORT_'+decision,targetId:target,reason}});return {ok:true};});}
 async audit(id:string,offset:number){await this.authorize(this.db,id,true);const rows=await this.db.adminAction.findMany({orderBy:[{createdAt:'desc'},{id:'desc'}],skip:offset,take:31});return {items:rows.slice(0,30),next:rows.length>30?offset+30:null};}
 async metrics(id:string){await this.authorize(this.db,id,true);return snapshot();}
 async health(id:string){await this.authorize(this.db,id,true);const [postgres,redis]=await Promise.allSettled([this.db.$queryRaw`SELECT 1`,this.sessions.healthy()]);return {postgres:postgres.status==='fulfilled',redis:redis.status==='fulfilled'&&redis.value,queues:redis.status==='fulfilled'&&redis.value?await queueStats():[],workersEnabled:process.env.WORKERS_ENABLED==='true'};}
}
