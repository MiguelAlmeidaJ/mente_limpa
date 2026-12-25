import { Controller, Get, Post, Put, Param, Body, Req, UseGuards, BadRequestException, ParseUUIDPipe } from '@nestjs/common';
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
 @Get(':id') detail(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.groups.detail(req.user.sub,id);}
 @Put(':id') update(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.groups.update(req.user.sub,id,parse(body));}
}
