import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import type { GroupDto } from './groups.dto';
@Injectable()
export class GroupsService {
 constructor(private db:PrismaService){}
 async list(userId:string){const rows=await this.db.groupMember.findMany({where:{userId},include:{group:{include:{_count:{select:{members:true}}}}},orderBy:{joinedAt:'desc'}});return rows.map(row=>({...row.group,role:row.role}));}
 async create(userId:string,dto:GroupDto){return this.db.group.create({data:{...dto,members:{create:{userId,role:'ADMIN'}}}});}
 async detail(userId:string,id:string){const group=await this.db.group.findFirst({where:{id,members:{some:{userId}}},include:{members:{select:{userId:true,role:true,joinedAt:true,user:{select:{name:true}}}}}});if(!group)throw new NotFoundException('Grupo não encontrado');return group;}
 async update(userId:string,id:string,dto:GroupDto){return this.db.$transaction(async tx=>{const member=await tx.groupMember.findUnique({where:{groupId_userId:{groupId:id,userId}}});if(!member)throw new NotFoundException('Grupo não encontrado');if(member.role!=='ADMIN')throw new ForbiddenException('Apenas administradores');return tx.group.update({where:{id},data:dto});});}
}
