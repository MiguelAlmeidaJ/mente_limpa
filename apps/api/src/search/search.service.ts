import { Injectable,NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
export type Kind='tasks'|'events'|'groups'|'thoughts'|'people';
export type Scope=Kind|'all';
const kinds:Kind[]=['tasks','events','groups','thoughts','people'];
@Injectable()
export class SearchService{
 constructor(private db:PrismaService){}
 private workspace(userId:string){return {OR:[{groupId:null,creatorId:userId},{group:{members:{some:{userId}}}}]};}
 private thoughts(id:string):Prisma.ThoughtWhereInput{return {OR:[{authorId:id,audience:{in:['PRIVATE','FOLLOWERS']}},{audience:'FOLLOWERS',author:{followers:{some:{followerId:id}}}},{audience:'GROUP',group:{members:{some:{userId:id}}}}]};}
 async find(userId:string,kind:Kind,q?:string,id?:string){
 const text={contains:q?.replace(/[\\%_]/g,c=>'\\'+c)||'',mode:'insensitive' as const};
 const identity=id?{id}:{};
 const take=id?1:8;
 switch(kind){
 case 'tasks':return (await this.db.task.findMany({where:{AND:[this.workspace(userId),identity,...(q?[{OR:[{title:text},{description:text}]}]:[])]},select:{id:true,title:true,description:true,status:true,priority:true,dueAt:true,group:{select:{name:true}},assignee:{select:{name:true}}},orderBy:[{updatedAt:'desc'},{id:'asc'}],take})).map(t=>({kind,id:t.id,title:t.title,subtitle:t.group?.name||'Pessoal',description:t.description,details:[t.status==='DONE'?'Concluída':t.status==='IN_PROGRESS'?'Em andamento':'Pendente',t.assignee?.name||'Sem responsável'],date:t.dueAt}));
 case 'events':return (await this.db.event.findMany({where:{AND:[this.workspace(userId),identity,...(q?[{OR:[{title:text},{description:text},{location:text}]}]:[])]},select:{id:true,title:true,description:true,location:true,startsAt:true,endsAt:true,allDay:true,group:{select:{name:true}}},orderBy:[{startsAt:'desc'},{id:'asc'}],take})).map(e=>({kind,id:e.id,title:e.title,subtitle:e.group?.name||'Pessoal',description:e.description,details:[e.allDay?'Dia inteiro':'Compromisso',e.location].filter(Boolean),date:e.startsAt,endDate:e.endsAt}));
 case 'groups':return (await this.db.group.findMany({where:{AND:[{members:{some:{userId}}},identity,...(q?[{OR:[{name:text},{description:text}]}]:[])]},select:{id:true,name:true,description:true,_count:{select:{members:true}}},orderBy:[{name:'asc'},{id:'asc'}],take})).map(g=>({kind,id:g.id,title:g.name,subtitle:g._count.members+' membros',description:g.description,details:[]}));
 case 'thoughts':return (await this.db.thought.findMany({where:{AND:[this.thoughts(userId),identity,...(q?[{body:text}]:[])]},select:{id:true,body:true,createdAt:true,audience:true,author:{select:{name:true,username:true}},group:{select:{name:true}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take})).map(t=>({kind,id:t.id,title:t.body,subtitle:t.author.name+(t.author.username?' · @'+t.author.username:''),description:'',details:[t.audience==='PRIVATE'?'Somente eu':t.audience==='GROUP'?t.group?.name||'Grupo':'Seguidores'],date:t.createdAt}));
 case 'people':return (await this.db.user.findMany({where:{AND:[{username:{not:null},discoverable:true,id:{not:userId}},identity,...(q?[{username:{startsWith:q.replace(/^@/,'').toLowerCase().replace(/[\\%_]/g,c=>'\\'+c)}}]:[])]},select:{id:true,name:true,username:true,bio:true},orderBy:[{username:'asc'},{id:'asc'}],take})).map(u=>({kind,id:u.id,title:u.name,subtitle:'@'+u.username,description:u.bio,details:[]}));
 }
 }
 async search(userId:string,q:string,scope:Scope){const selected=scope==='all'?kinds:[scope];const items=(await Promise.all(selected.map(kind=>this.find(userId,kind,q)))).flat();return {items};}
 async detail(userId:string,kind:Kind,id:string){const result=await this.find(userId,kind,undefined,id);if(!result.length)throw new NotFoundException('Registro não encontrado');return result[0];}
}
