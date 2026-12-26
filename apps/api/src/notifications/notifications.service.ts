import { Injectable } from '@nestjs/common';
import { Prisma, NotificationKind } from '@prisma/client';
import { PrismaService } from '../prisma.service';
export const defaults={tasks:true,events:true,groups:true,social:true};
export type Preferences=typeof defaults;
const category:Record<NotificationKind,keyof Preferences>={TASK_ASSIGNED:'tasks',TASK_DUE:'tasks',EVENT_SOON:'events',GROUP_JOIN:'groups',FOLLOW:'social',LIKE:'social'};
export async function notify(tx:Prisma.TransactionClient,userId:string,kind:NotificationKind,sourceId:string,dedupeKey:string){
 const prefs=await tx.notificationPreference.findUnique({where:{userId}});
 if(prefs&&!prefs[category[kind]])return;
 await tx.notification.createMany({data:[{userId,kind,sourceId,dedupeKey}],skipDuplicates:true});
}
const messages:Record<NotificationKind,string>={TASK_ASSIGNED:'Uma tarefa foi atribuída a você.',TASK_DUE:'Uma tarefa sua vence nas próximas 24 horas.',EVENT_SOON:'Você tem um compromisso na próxima hora.',GROUP_JOIN:'Um novo membro entrou em um dos seus grupos.',FOLLOW:'Você recebeu um novo seguidor.',LIKE:'Um pensamento seu recebeu uma curtida.'};
const destination:Record<NotificationKind,number>={TASK_ASSIGNED:1,TASK_DUE:1,EVENT_SOON:2,GROUP_JOIN:3,FOLLOW:4,LIKE:4};
@Injectable()
export class NotificationsService{
 constructor(private db:PrismaService){}
 async preferences(userId:string){const p=await this.db.notificationPreference.findUnique({where:{userId}});return p?{tasks:p.tasks,events:p.events,groups:p.groups,social:p.social}:defaults;}
 async save(userId:string,data:Preferences){await this.db.notificationPreference.upsert({where:{userId},create:{userId,...data},update:data});return data;}
 async reminders(userId:string,prefs:Preferences){
 const now=new Date();
 const visible={OR:[{groupId:null,creatorId:userId},{group:{members:{some:{userId}}}}]};
 const [tasks,events]=await Promise.all([prefs.tasks? this.db.task.findMany({where:{...visible,assigneeId:userId,status:{not:'DONE'},dueAt:{gte:now,lte:new Date(now.getTime()+86400000)}},select:{id:true,dueAt:true},orderBy:[{dueAt:'asc'},{id:'asc'}],take:500}):Promise.resolve([]),prefs.events? this.db.event.findMany({where:{...visible,startsAt:{gte:now,lte:new Date(now.getTime()+3600000)}},select:{id:true,startsAt:true},orderBy:[{startsAt:'asc'},{id:'asc'}],take:500}):Promise.resolve([])]);
 const data:Prisma.NotificationCreateManyInput[]=[...tasks.map(t=>({userId,kind:NotificationKind.TASK_DUE,sourceId:t.id,dedupeKey:'due:'+t.id+':'+t.dueAt?.toISOString()})),...events.map(e=>({userId,kind:NotificationKind.EVENT_SOON,sourceId:e.id,dedupeKey:'event:'+e.id+':'+e.startsAt.toISOString()}))];
 if(data.length)await this.db.notification.createMany({data,skipDuplicates:true});
 }
 async list(userId:string){
 const prefs=await this.preferences(userId);
 if(process.env.WORKERS_ENABLED!=='true')await this.reminders(userId,prefs);
 const enabled=(Object.keys(category) as NotificationKind[]).filter(k=>prefs[category[k]]);
 const where={userId,kind:{in:enabled}};
 const [rows,unread]=await this.db.$transaction([this.db.notification.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],take:100}),this.db.notification.count({where:{...where,readAt:null}})]);
 return {items:rows.map(n=>({id:n.id,kind:n.kind,message:messages[n.kind],destination:destination[n.kind],createdAt:n.createdAt,readAt:n.readAt})),unread};
 }
 async read(userId:string,id?:string){await this.db.notification.updateMany({where:{userId,readAt:null,...(id?{id}:{})},data:{readAt:new Date()}});return {ok:true};}
}
