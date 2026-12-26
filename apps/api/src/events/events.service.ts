import {activity} from '../workspace-activity';
import { randomUUID } from 'node:crypto';
import { occurrence } from '../recurrence';
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Prisma, type Event } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import type { EventDto,EditEventDto } from './events.dto';
const include={group:{select:{id:true,name:true}},creator:{select:{id:true,name:true}}} as const;
@Injectable()
export class EventsService{
 constructor(private db:PrismaService){}
 private visible(userId:string):Prisma.EventWhereInput{return {OR:[{groupId:null,creatorId:userId},{group:{members:{some:{userId}}}}]};}
 async list(userId:string,from:string,to:string){
 const rows=await this.db.event.findMany({where:{...this.visible(userId),startsAt:{lt:new Date(to)},endsAt:{gt:new Date(from)}},include,orderBy:[{startsAt:'asc'},{id:'asc'}],take:1001});
 const admins=new Set((await this.db.groupMember.findMany({where:{userId,role:'ADMIN'},select:{groupId:true}})).map(m=>m.groupId));
 return {items:rows.slice(0,1000).map(e=>({...e,canEdit:e.creatorId===userId||!!e.groupId&&admins.has(e.groupId)})),truncated:rows.length>1000};
 }
 private async groupLock(tx:Prisma.TransactionClient,id:string,userId:string){
 const rows=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Group" WHERE id = ${id} FOR UPDATE`;
 if(!rows.length)throw new NotFoundException('Grupo não encontrado');
 const m=await tx.groupMember.findUnique({where:{groupId_userId:{groupId:id,userId}}});if(!m)throw new NotFoundException('Grupo não encontrado');return m;
 }
 async create(userId:string,dto:EventDto){return this.db.$transaction(async tx=>{
 if(dto.groupId)await this.groupLock(tx,dto.groupId,userId);
 const {recurrence,...fields}=dto;
 const startsAt=new Date(fields.startsAt),endsAt=new Date(fields.endsAt),seriesId=recurrence?randomUUID():null;
 const first=await tx.event.create({data:{...fields,seriesId,creatorId:userId,startsAt,endsAt},include});
 if(recurrence)await tx.event.createMany({data:Array.from({length:recurrence.count-1},(_,i)=>{const start=occurrence(startsAt,recurrence,i+1);return {...fields,seriesId,creatorId:userId,startsAt:start,endsAt:new Date(start.getTime()+endsAt.getTime()-startsAt.getTime())};})});
 await activity(tx,first.groupId,userId,'EVENT_CREATED',first.id,first.title,recurrence?'Série: '+recurrence.count+' ocorrências':'');
 return first;
 });}
 private async locked<T>(userId:string,id:string,work:(tx:Prisma.TransactionClient,event:Event)=>Promise<T>){
 return this.db.$transaction(async tx=>{
 const first=await tx.event.findFirst({where:{id,...this.visible(userId)}});if(!first)throw new NotFoundException('Compromisso não encontrado');
 const membership=first.groupId?await this.groupLock(tx,first.groupId,userId):null;
 const rows=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;
 if(!rows.length)throw new NotFoundException('Compromisso não encontrado');
 const event=await tx.event.findFirst({where:{id,...this.visible(userId)}});if(!event)throw new NotFoundException('Compromisso não encontrado');
 if(event.creatorId!==userId&&membership?.role!=='ADMIN')throw new ForbiddenException('Sem permissão para alterar compromisso');
 return work(tx,event);
 });}
 async update(userId:string,id:string,dto:EditEventDto){return this.locked(userId,id,async(tx,event)=>{const updated=await tx.event.update({where:{id},data:{...dto,startsAt:new Date(dto.startsAt),endsAt:new Date(dto.endsAt)},include});await activity(tx,event.groupId,userId,'EVENT_UPDATED',id,updated.title);return updated;});}
 async delete(userId:string,id:string){return this.locked(userId,id,async(tx,event)=>{await activity(tx,event.groupId,userId,'EVENT_DELETED',id,event.title);await tx.event.delete({where:{id}});return {ok:true};});}
}
