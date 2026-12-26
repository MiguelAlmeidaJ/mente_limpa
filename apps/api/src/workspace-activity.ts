import type { Prisma } from '@prisma/client';
export type ActivityKind='TASK_CREATED'|'TASK_UPDATED'|'TASK_STATUS'|'TASK_DELETED'|'SUBTASK_ADDED'|'SUBTASK_UPDATED'|'SUBTASK_DELETED'|'EVENT_CREATED'|'EVENT_UPDATED'|'EVENT_DELETED'|'GROUP_CREATED'|'GROUP_UPDATED'|'MEMBER_JOINED'|'MEMBER_REMOVED'|'MEMBER_LEFT'|'ADMIN_TRANSFERRED';
export async function activity(tx:Prisma.TransactionClient,groupId:string|null,actorId:string,kind:ActivityKind,sourceId:string|null,title:string,detail=''){
 if(!groupId)return;
 await tx.workspaceActivity.create({data:{groupId,actorId,kind,sourceId,title,detail}});
}
