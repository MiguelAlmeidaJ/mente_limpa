import { Controller, Get, Post, Put, Delete, Param, Query, Body, Req, UseGuards, BadRequestException, ParseUUIDPipe, HttpCode } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AuthGuard, type AuthRequest } from '../auth/auth.guard';
import { GroupsService } from './groups.service';
import { groupSchema } from './groups.dto';
function parse(body:unknown){const result=groupSchema.safeParse(body);if(!result.success)throw new BadRequestException('Dados do grupo inválidos');return result.data;}
@Controller('groups')
@UseGuards(AuthGuard)
export class GroupsController {
 constructor(private groups:GroupsService){}
 @Get() list(@Req() req:AuthRequest){return this.groups.list(req.user.sub);}
 @Post() create(@Req() req:AuthRequest,@Body() body:unknown){return this.groups.create(req.user.sub,parse(body));}
 @Post('join') @HttpCode(200) @Throttle({default:{limit:10,ttl:60000}})
 join(@Req() req:AuthRequest,@Body() body:unknown){const result=z.object({code:z.string().trim().toLowerCase().regex(/^[0-9a-f]{32}$/)}).strict().safeParse(body);if(!result.success)throw new BadRequestException('Código inválido');return this.groups.join(req.user.sub,result.data.code);}
 @Get(':id/history') history(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() input:unknown){const parsed=z.object({category:z.enum(['ALL','TASK','SUBTASK','EVENT','MEMBER','GROUP']).default('ALL'),cursor:z.string().uuid().optional()}).strict().safeParse(input);if(!parsed.success)throw new BadRequestException('Filtro inválido');return this.groups.history(req.user.sub,id,parsed.data.category,parsed.data.cursor);}
 @Get(':id/overview') overview(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.overview(req.user.sub,id);}
 @Get(':id') detail(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.detail(req.user.sub,id);}
 @Put(':id') update(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.groups.update(req.user.sub,id,parse(body));}
 @Delete(':id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.delete(req.user.sub,id);}
 @Post(':id/invitations') @Throttle({default:{limit:10,ttl:60000}})
 invite(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.invite(req.user.sub,id);}
 @Get(':id/invitations') invitations(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.invitations(req.user.sub,id);}
 @Delete(':id/invitations/:inviteId') revoke(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Param('inviteId',ParseUUIDPipe) inviteId:string){return this.groups.revoke(req.user.sub,id,inviteId);}
 @Delete(':id/members/:userId') remove(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Param('userId',ParseUUIDPipe) userId:string){return this.groups.remove(req.user.sub,id,userId);}
 @Post(':id/leave') @HttpCode(200) leave(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.leave(req.user.sub,id);}
 @Post(':id/transfer/:userId') @HttpCode(200) transfer(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Param('userId',ParseUUIDPipe) userId:string){return this.groups.transfer(req.user.sub,id,userId);}
}
