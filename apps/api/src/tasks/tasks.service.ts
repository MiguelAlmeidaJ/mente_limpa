import {activity} from '../workspace-activity';
import { randomUUID } from 'node:crypto';
import { occurrence } from '../recurrence';
import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Prisma, TaskStatus, type Task } from '@prisma/client';
import { notify } from '../notifications/notifications.service';
import { PrismaService } from '../prisma.service';
import type { CreateTaskDto,UpdateTaskDto } from './tasks.dto';
const include={subtasks:{orderBy:[{createdAt:'asc'},{id:'asc'}],select:{id:true,title:true,done:true}},group:{select:{id:true,name:true}},assignee:{select:{id:true,name:true}},creator:{select:{id:true,name:true}}} satisfies Prisma.TaskInclude;
@Injectable()
export class TasksService {
 constructor(private db:PrismaService){}
 private visible(userId:string):Prisma.TaskWhereInput{return {OR:[{groupId:null,creatorId:userId},{group:{members:{some:{userId}}}}]};}
 async list(userId:string){const rows=await this.db.task.findMany({where:this.visible(userId),include,orderBy:[{createdAt:'desc'},{id:'desc'}],take:500});const memberships=await this.db.groupMember.findMany({where:{userId},select:{groupId:true,role:true}});const admins=new Set(memberships.filter(m=>m.role==='ADMIN').map(m=>m.groupId));return rows.map(t=>{const canEdit=t.creatorId===userId||!!t.groupId&&admins.has(t.groupId);return {...t,canEdit,canChangeStatus:canEdit||t.assigneeId===userId};});}
 private async lockGroup(tx:Prisma.TransactionClient,id:string,userId:string){
 const rows=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Group" WHERE id = ${id} FOR UPDATE`;
 if(!rows.length)throw new NotFoundException('Grupo não encontrado');
 const membership=await tx.groupMember.findUnique({where:{groupId_userId:{groupId:id,userId}}});
 if(!membership)throw new NotFoundException('Grupo não encontrado');return membership;
 }
 private async assignee(tx:Prisma.TransactionClient,groupId:string|null,userId:string,id:string|null){
 if(!groupId){if(id&&id!==userId)throw new BadRequestException('Tarefa pessoal só pode ser atribuída a você');return userId;}
 if(id&&!await tx.groupMember.findUnique({where:{groupId_userId:{groupId,userId:id}}}))throw new BadRequestException('Responsável deve pertencer ao grupo');
 return id;
 }
 async create(userId:string,dto:CreateTaskDto){return this.db.$transaction(async tx=>{
 if(dto.groupId)await this.lockGroup(tx,dto.groupId,userId);
 const assigneeId=await this.assignee(tx,dto.groupId,userId,dto.assigneeId);
 const {recurrence,...fields}=dto;
 if(recurrence&&!fields.dueAt)throw new BadRequestException('Defina um prazo para repetir a tarefa');
 const seriesId=recurrence?randomUUID():null;
 const task=await tx.task.create({data:{...fields,seriesId,creatorId:userId,assigneeId,dueAt:fields.dueAt?new Date(fields.dueAt):null},include});
 if(recurrence&&fields.dueAt){const base=new Date(fields.dueAt);await tx.task.createMany({data:Array.from({length:recurrence.count-1},(_,i)=>({...fields,seriesId,creatorId:userId,assigneeId,dueAt:occurrence(base,recurrence,i+1)}))});}
 if(assigneeId&&assigneeId!==userId)await notify(tx,assigneeId,'TASK_ASSIGNED',task.id,'assigned:'+task.id+':'+task.updatedAt.toISOString());
 await activity(tx,task.groupId,userId,'TASK_CREATED',task.id,task.title,recurrence?'Série: '+recurrence.count+' ocorrências':'');
 return task;
 });}
 private async locked<T>(userId:string,id:string,work:(tx:Prisma.TransactionClient,task:Task,manager:boolean)=>Promise<T>){
 return this.db.$transaction(async tx=>{
 const initial=await tx.task.findFirst({where:{id,...this.visible(userId)}});
 if(!initial)throw new NotFoundException('Tarefa não encontrada');
 const membership=initial.groupId?await this.lockGroup(tx,initial.groupId,userId):null;
 const rows=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Task" WHERE id = ${id} FOR UPDATE`;
 if(!rows.length)throw new NotFoundException('Tarefa não encontrada');
 const task=await tx.task.findFirst({where:{id,...this.visible(userId)}});
 if(!task)throw new NotFoundException('Tarefa não encontrada');
 return work(tx,task,task.creatorId===userId||membership?.role==='ADMIN');
 });}
 async update(userId:string,id:string,dto:UpdateTaskDto){return this.locked(userId,id,async(tx,task,manager)=>{
 if(!manager)throw new ForbiddenException('Sem permissão para editar');
 const {assigneeId,dueAt,...data}=dto;
 const updated=await tx.task.update({where:{id},data:{...data,...(assigneeId!==undefined?{assigneeId:await this.assignee(tx,task.groupId,userId,assigneeId)}:{}),...(dueAt!==undefined?{dueAt:dueAt?new Date(dueAt):null}:{})},include});
 if(updated.assigneeId&&updated.assigneeId!==userId&&updated.assigneeId!==task.assigneeId)await notify(tx,updated.assigneeId,'TASK_ASSIGNED',id,'assigned:'+id+':'+updated.updatedAt.toISOString());
 await activity(tx,task.groupId,userId,'TASK_UPDATED',id,updated.title,[task.title!==updated.title?'Título':null,task.description!==updated.description?'Descrição':null,task.priority!==updated.priority?'Prioridade: '+task.priority+' → '+updated.priority:null,task.assigneeId!==updated.assigneeId?'Responsável':null,task.dueAt?.getTime()!==updated.dueAt?.getTime()?'Prazo':null].filter(Boolean).join(' · '));
 return updated;
 });}
 async status(userId:string,id:string,status:TaskStatus){return this.locked(userId,id,async(tx,task,manager)=>{
 if(!manager&&task.assigneeId!==userId)throw new ForbiddenException('Sem permissão para alterar o status');
 const updated=await tx.task.update({where:{id},data:{status,completedAt:status==='DONE'?task.completedAt||new Date():null},include});
 if(task.status!==status)await activity(tx,task.groupId,userId,'TASK_STATUS',id,task.title,task.status+' → '+status);
 return updated;
 });}
 async addSubtask(userId:string,id:string,title:string){return this.locked(userId,id,async(tx,task,manager)=>{if(!manager)throw new ForbiddenException('Sem permissão para adicionar subtarefas');if(await tx.subtask.count({where:{taskId:task.id}})>=50)throw new BadRequestException('Limite de 50 subtarefas');const sub=await tx.subtask.create({data:{taskId:task.id,title}});await activity(tx,task.groupId,userId,'SUBTASK_ADDED',id,task.title);return sub;});}
 async updateSubtask(userId:string,id:string,subId:string,data:{title?:string;done?:boolean}){return this.locked(userId,id,async(tx,task,manager)=>{if(!manager&&(task.assigneeId!==userId||data.title!==undefined))throw new ForbiddenException('Sem permissão para alterar subtarefa');const result=await tx.subtask.updateMany({where:{id:subId,taskId:task.id},data});if(!result.count)throw new NotFoundException('Subtarefa não encontrada');await activity(tx,task.groupId,userId,'SUBTASK_UPDATED',id,task.title);return {ok:true};});}
 async deleteSubtask(userId:string,id:string,subId:string){return this.locked(userId,id,async(tx,task,manager)=>{if(!manager)throw new ForbiddenException('Sem permissão para excluir subtarefa');const result=await tx.subtask.deleteMany({where:{id:subId,taskId:task.id}});if(!result.count)throw new NotFoundException('Subtarefa não encontrada');await activity(tx,task.groupId,userId,'SUBTASK_DELETED',id,task.title);return {ok:true};});}
 async delete(userId:string,id:string){return this.locked(userId,id,async(tx,task,manager)=>{
 if(!manager)throw new ForbiddenException('Sem permissão para excluir');
 await activity(tx,task.groupId,userId,'TASK_DELETED',id,task.title);
 await tx.task.delete({where:{id:task.id}});return {ok:true};
 });}
}
