import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import {unblocked} from '../social/visibility';
import { Prisma } from '@prisma/client';
import { randomBytes, createHash } from 'node:crypto';
import { notify } from '../notifications/notifications.service';
import { PrismaService } from '../prisma.service';
import type { GroupDto } from './groups.dto';
const digest=(code:string)=>createHash('sha256').update(code).digest('hex');
@Injectable()
export class GroupsService {
 constructor(private db:PrismaService){}
 private async locked<T>(id:string,work:(tx:Prisma.TransactionClient)=>Promise<T>){
  return this.db.$transaction(async tx=>{
   const rows=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Group" WHERE id = ${id} FOR UPDATE`;
   if(!rows.length)throw new NotFoundException('Grupo não encontrado');
   return work(tx);
  });
 }
 private async member(tx:Prisma.TransactionClient,groupId:string,userId:string,admin=false){
  const row=await tx.groupMember.findUnique({where:{groupId_userId:{groupId,userId}}});
  if(!row)throw new NotFoundException('Grupo não encontrado');
  if(admin&&row.role!=='ADMIN')throw new ForbiddenException('Apenas administradores');
  return row;
 }
 async list(userId:string){const rows=await this.db.groupMember.findMany({where:{userId},include:{group:{include:{_count:{select:{members:true}}}}},orderBy:{joinedAt:'desc'}});return rows.map(row=>({...row.group,role:row.role}));}
 async create(userId:string,dto:GroupDto){return this.db.group.create({data:{...dto,members:{create:{userId,role:'ADMIN'}}}});}
 async detail(userId:string,id:string){const group=await this.db.group.findFirst({where:{id,members:{some:{userId}}},include:{members:{select:{userId:true,role:true,joinedAt:true,user:{select:{name:true}}}}}});if(!group)throw new NotFoundException('Grupo não encontrado');return {...group,myRole:group.members.find(m=>m.userId===userId)?.role,myId:userId};}
 async overview(userId:string,id:string){return this.locked(id,async tx=>{
 await this.member(tx,id,userId);
 const now=new Date();
 const [counts,overdue,members,tasks,events,thoughts,upcoming]=await Promise.all([
 tx.task.groupBy({by:['status'],where:{groupId:id},_count:{_all:true}}),
 tx.task.count({where:{groupId:id,status:{not:'DONE'},dueAt:{lt:now}}}),
 tx.groupMember.count({where:{groupId:id}}),
 tx.task.findMany({where:{groupId:id},select:{id:true,title:true,status:true,priority:true,dueAt:true,updatedAt:true,assignee:{select:{name:true}}},orderBy:[{updatedAt:'desc'},{id:'asc'}],take:50}),
 tx.event.findMany({where:{groupId:id,endsAt:{gt:now}},select:{id:true,title:true,startsAt:true,endsAt:true,allDay:true},orderBy:[{startsAt:'asc'},{id:'asc'}],take:50}),
 tx.thought.findMany({where:{groupId:id,audience:'GROUP',author:unblocked(userId)},select:{id:true,body:true,createdAt:true,author:{select:{name:true}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take:10}),
 tx.event.count({where:{groupId:id,endsAt:{gt:now}}})
 ]);
 const count=(status:string)=>counts.find(c=>c.status===status)?._count._all||0;
 return {metrics:{todo:count('TODO'),inProgress:count('IN_PROGRESS'),done:count('DONE'),overdue,members,upcoming},tasks,events,thoughts};
 });}
 async update(userId:string,id:string,dto:GroupDto){return this.locked(id,async tx=>{await this.member(tx,id,userId,true);return tx.group.update({where:{id},data:dto});});}
 async invite(userId:string,id:string){return this.locked(id,async tx=>{
  await this.member(tx,id,userId,true);
  await tx.groupInvitation.deleteMany({where:{groupId:id,expiresAt:{lte:new Date()}}});
  if(await tx.groupInvitation.count({where:{groupId:id}})>=20)throw new ConflictException('Revogue convites antigos antes de criar outros');
  const code=randomBytes(16).toString('hex');
  const expiresAt=new Date(Date.now()+24*60*60*1000);
  const invite=await tx.groupInvitation.create({data:{groupId:id,digest:digest(code),expiresAt},select:{id:true,expiresAt:true}});
  return {...invite,code};
 });}
 async invitations(userId:string,id:string){return this.locked(id,async tx=>{await this.member(tx,id,userId,true);return tx.groupInvitation.findMany({where:{groupId:id,expiresAt:{gt:new Date()}},select:{id:true,createdAt:true,expiresAt:true},orderBy:{createdAt:'desc'}});});}
 async revoke(userId:string,id:string,inviteId:string){return this.locked(id,async tx=>{await this.member(tx,id,userId,true);await tx.groupInvitation.deleteMany({where:{id:inviteId,groupId:id}});return {ok:true};});}
 async join(userId:string,code:string){
  const key=digest(code);
  const invite=await this.db.groupInvitation.findUnique({where:{digest:key},select:{groupId:true}});
  if(!invite)throw new BadRequestException('Convite inválido, utilizado ou expirado');
  return this.locked(invite.groupId,async tx=>{
   const valid=await tx.groupInvitation.findUnique({where:{digest:key}});
   if(!valid||valid.expiresAt<=new Date())throw new BadRequestException('Convite inválido, utilizado ou expirado');
   const member=await tx.groupMember.findUnique({where:{groupId_userId:{groupId:valid.groupId,userId}}});
   if(member)throw new ConflictException('Você já participa deste grupo');
   const consumed=await tx.groupInvitation.deleteMany({where:{id:valid.id,digest:key,expiresAt:{gt:new Date()}}});
   if(consumed.count!==1)throw new BadRequestException('Convite inválido, utilizado ou expirado');
   await tx.groupMember.create({data:{groupId:valid.groupId,userId,role:'MEMBER'}});
   const admins=await tx.groupMember.findMany({where:{groupId:valid.groupId,role:'ADMIN'},select:{userId:true}});
   for(const admin of admins)await notify(tx,admin.userId,'GROUP_JOIN',valid.groupId,'join:'+valid.groupId+':'+userId+':'+valid.id);
   return {id:valid.groupId};
  });
 }
 async remove(userId:string,id:string,targetId:string){return this.locked(id,async tx=>{
  await this.member(tx,id,userId,true);
  if(userId===targetId)throw new BadRequestException('Use a opção sair do grupo');
  const target=await this.member(tx,id,targetId);
  if(target.role==='ADMIN')throw new ForbiddenException('Não é possível remover outro administrador');
  await tx.task.updateMany({where:{groupId:id,assigneeId:targetId},data:{assigneeId:null}});
  await tx.groupMember.delete({where:{groupId_userId:{groupId:id,userId:targetId}}});return {ok:true};
 });}
 async leave(userId:string,id:string){return this.locked(id,async tx=>{
  const row=await this.member(tx,id,userId);
  if(row.role==='ADMIN'&&await tx.groupMember.count({where:{groupId:id,role:'ADMIN'}})<=1)throw new ConflictException('Transfira a administração ou exclua o grupo');
  await tx.task.updateMany({where:{groupId:id,assigneeId:userId},data:{assigneeId:null}});
  await tx.groupMember.delete({where:{groupId_userId:{groupId:id,userId}}});return {ok:true};
 });}
 async transfer(userId:string,id:string,targetId:string){return this.locked(id,async tx=>{
  await this.member(tx,id,userId,true);
  if(userId===targetId)throw new BadRequestException('Escolha outro membro');
  await this.member(tx,id,targetId);
  await tx.groupMember.update({where:{groupId_userId:{groupId:id,userId:targetId}},data:{role:'ADMIN'}});
  await tx.groupMember.update({where:{groupId_userId:{groupId:id,userId}},data:{role:'MEMBER'}});
  return {ok:true};
 });}
 async delete(userId:string,id:string){return this.locked(id,async tx=>{await this.member(tx,id,userId,true);await tx.group.delete({where:{id}});return {ok:true};});}
}
