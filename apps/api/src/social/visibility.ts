import type {Prisma} from '@prisma/client';
export function unblocked(id:string):Prisma.UserWhereInput{return {blockedUsers:{none:{blockedId:id}},blockedBy:{none:{blockerId:id}}};}
export function visibleThoughts(id:string):Prisma.ThoughtWhereInput{return {author:unblocked(id),OR:[{authorId:id,audience:{in:['PRIVATE','FOLLOWERS']}},{audience:'FOLLOWERS',author:{followers:{some:{followerId:id}}}},{audience:'GROUP',group:{members:{some:{userId:id}}}}]};}
export async function lockPair(tx:Prisma.TransactionClient,a:string,b:string){await tx.$queryRaw `SELECT id FROM "User" WHERE id IN (${a},${b}) ORDER BY id FOR UPDATE`;}
