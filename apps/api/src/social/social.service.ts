import { Injectable, BadRequestException, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import {unblocked,visibleThoughts,lockPair} from './visibility';
import { Prisma } from '@prisma/client';
import { notify } from '../notifications/notifications.service';
import { PrismaService } from '../prisma.service';
import type { ProfileDto,ThoughtDto,FeedDto } from './social.dto';
const publicProfile={id:true,name:true,username:true,bio:true} as const;
@Injectable()
export class SocialService {
 constructor(private db:PrismaService){}
 private visible(id:string):Prisma.ThoughtWhereInput{return visibleThoughts(id);}
 async me(id:string){return this.db.user.findUniqueOrThrow({where:{id},select:{...publicProfile,avatar:true,discoverable:true,showConnections:true,_count:{select:{followers:true,following:true}}}});}
 async profile(id:string,dto:ProfileDto){try{return await this.db.user.update({where:{id},data:dto,select:publicProfile});}catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException('Nome de usuário já utilizado');throw e;}}
 async identity(id:string,data:{name:string;avatar:string|null;discoverable:boolean;showConnections:boolean}){return this.db.user.update({where:{id},data,select:{...publicProfile,avatar:true,discoverable:true,showConnections:true}});}
 private access(id:string,target:string):Prisma.UserWhereInput{return {id:target,...unblocked(id),OR:[{id},{username:{not:null},OR:[{discoverable:true},{followers:{some:{followerId:id}}},{following:{some:{followingId:id}}}]}]};}
 async person(id:string,target:string){
 const p=await this.db.user.findFirst({where:this.access(id,target),select:{...publicProfile,avatar:true,showConnections:true,followers:{where:{followerId:id},select:{followerId:true}},_count:{select:{followers:true,following:true}}}});
 if(!p)throw new NotFoundException('Perfil não encontrado');
 const {followers,_count,showConnections,...profile}=p;
 const thoughts=await this.db.thought.findMany({where:{authorId:target,...this.visible(id)},select:{id:true,body:true,createdAt:true},orderBy:[{createdAt:'desc'},{id:'asc'}],take:10});
 return {...profile,isFollowing:followers.length>0,connections:showConnections||id===target?_count:null,thoughts};
 }
 async connections(id:string,target:string,direction:'followers'|'following',offset:number){
 const profile=await this.db.user.findFirst({where:this.access(id,target),select:{showConnections:true}});
 if(!profile)throw new NotFoundException('Perfil não encontrado');
 if(id!==target&&!profile.showConnections)throw new ForbiddenException('Lista de conexões privada');
 const where:Prisma.FollowWhereInput=direction==='followers'?{followingId:target,follower:{...unblocked(id),OR:[{id},{discoverable:true},{followers:{some:{followerId:id}}},{following:{some:{followingId:id}}}]}}:{followerId:target,following:{...unblocked(id),OR:[{id},{discoverable:true},{followers:{some:{followerId:id}}},{following:{some:{followingId:id}}}]}};
 const rows=await this.db.follow.findMany({where,select:{follower:{select:publicProfile},following:{select:publicProfile}},orderBy:[{createdAt:'desc'},{followerId:'asc'},{followingId:'asc'}],skip:offset,take:31});
 return {items:rows.slice(0,30).map(r=>direction==='followers'?r.follower:r.following),next:rows.length>30?offset+30:null};
 }
 async removeFollower(id:string,target:string){await this.db.follow.deleteMany({where:{followingId:id,followerId:target}});return {ok:true};}
 async search(id:string,q:string){const rows=await this.db.user.findMany({where:{...unblocked(id),id:{not:id},discoverable:true,username:{startsWith:q.toLowerCase().replace(/[\\%_]/g,c=>'\\'+c)}},select:{...publicProfile,followers:{where:{followerId:id},select:{followerId:true}}},take:30,orderBy:{username:'asc'}});return rows.map(({followers,...p})=>({...p,isFollowing:followers.length>0}));}
 async follow(id:string,target:string){if(id===target)throw new BadRequestException('Não é possível seguir a própria conta');return this.db.$transaction(async tx=>{await lockPair(tx,id,target);const user=await tx.user.findFirst({where:this.access(id,target),select:{id:true}});if(!user)throw new NotFoundException('Perfil não encontrado');const created=await tx.follow.createMany({data:[{followerId:id,followingId:target}],skipDuplicates:true});if(created.count)await notify(tx,target,'FOLLOW',id,'follow:'+id);return {ok:true};});}
 async block(id:string,target:string){if(id===target)throw new BadRequestException('Não é possível bloquear a própria conta');return this.db.$transaction(async tx=>{await lockPair(tx,id,target);if(!await tx.user.findUnique({where:{id:target},select:{id:true}}))throw new NotFoundException('Perfil não encontrado');await tx.userBlock.createMany({data:[{blockerId:id,blockedId:target}],skipDuplicates:true});await tx.follow.deleteMany({where:{OR:[{followerId:id,followingId:target},{followerId:target,followingId:id}]}});await tx.thoughtLike.deleteMany({where:{OR:[{userId:id,thought:{authorId:target}},{userId:target,thought:{authorId:id}}]}});return {ok:true};});}
 async unblock(id:string,target:string){await this.db.userBlock.deleteMany({where:{blockerId:id,blockedId:target}});return {ok:true};}
 async blocks(id:string){return (await this.db.userBlock.findMany({where:{blockerId:id},select:{blocked:{select:publicProfile}},orderBy:[{createdAt:'desc'},{blockedId:'asc'}],take:100})).map(r=>r.blocked);}
 async report(id:string,thoughtId:string,reason:string){return this.db.$transaction(async tx=>{const thought=await tx.thought.findFirst({where:{id:thoughtId,...this.visible(id),authorId:{not:id}},select:{id:true}});if(!thought)throw new NotFoundException('Pensamento não encontrado');await tx.thoughtReport.createMany({data:[{reporterId:id,thoughtId,reason}],skipDuplicates:true});return {ok:true};});}
 async unfollow(id:string,target:string){await this.db.follow.deleteMany({where:{followerId:id,followingId:target}});return {ok:true};}
 async feed(id:string,dto:FeedDto){
 const scope:Prisma.ThoughtWhereInput=dto.scope==='MINE'?{authorId:id}:dto.scope==='FOLLOWING'?{audience:'FOLLOWERS',authorId:{not:id}}:dto.scope==='GROUPS'?{audience:'GROUP'}:{};
 const where:Prisma.ThoughtWhereInput={AND:[this.visible(id),scope]};
 if(dto.cursor){const cursor=await this.db.thought.findFirst({where:{id:dto.cursor,...where},select:{createdAt:true,id:true}});if(!cursor)throw new BadRequestException('Cursor inválido');where.AND=[this.visible(id),scope,{OR:[{createdAt:{lt:cursor.createdAt}},{createdAt:cursor.createdAt,id:{lt:cursor.id}}]}];}
 const rows=await this.db.thought.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],take:31,include:{author:{select:publicProfile},group:{select:{id:true,name:true}},_count:{select:{likes:true}},likes:{where:{userId:id},select:{userId:true}}}});
 const items=rows.slice(0,30).map(({likes,_count,...p})=>({...p,liked:likes.length>0,likeCount:_count.likes,canDelete:p.authorId===id}));
 return {items,nextCursor:rows.length>30?items[items.length-1].id:null};
 }
 async create(id:string,dto:ThoughtDto){return this.db.$transaction(async tx=>{
 const user=await tx.user.findUniqueOrThrow({where:{id},select:{username:true}});
 if(!user.username)throw new ForbiddenException('Defina seu nome de usuário primeiro');
 if(dto.groupId){const group=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "Group" WHERE id = ${dto.groupId} FOR UPDATE`;if(!group.length||!await tx.groupMember.findUnique({where:{groupId_userId:{groupId:dto.groupId,userId:id}}}))throw new NotFoundException('Grupo não encontrado');}
 return tx.thought.create({data:{...dto,authorId:id},select:{id:true}});
 });}
 async like(id:string,thoughtId:string,liked:boolean){return this.db.$transaction(async tx=>{
 const initial=await tx.thought.findFirst({where:{id:thoughtId,...this.visible(id)},select:{groupId:true,authorId:true}});
 if(!initial)throw new NotFoundException('Pensamento não encontrado');
 if(initial.groupId)await tx.$queryRaw `SELECT id FROM "Group" WHERE id = ${initial.groupId} FOR UPDATE`;
 await lockPair(tx,id,initial.authorId);
 const post=await tx.thought.findFirst({where:{id:thoughtId,...this.visible(id)},select:{id:true}});
 if(!post)throw new NotFoundException('Pensamento não encontrado');
 if(liked){const created=await tx.thoughtLike.createMany({data:[{thoughtId,userId:id}],skipDuplicates:true});if(created.count&&initial.authorId!==id)await notify(tx,initial.authorId,'LIKE',thoughtId,'like:'+thoughtId+':'+id);}
 else await tx.thoughtLike.deleteMany({where:{thoughtId,userId:id}});
 return {ok:true};
 });}
 async delete(id:string,thoughtId:string){const result=await this.db.thought.deleteMany({where:{id:thoughtId,authorId:id,...this.visible(id)}});if(!result.count)throw new NotFoundException('Pensamento não encontrado');return {ok:true};}
}
