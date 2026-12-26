import { Controller,Get,Post,Patch,Delete,Param,Body,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { TasksService } from './tasks.service';
import { createTaskSchema,updateTaskSchema,statusSchema,subtaskCreateSchema,subtaskUpdateSchema } from './tasks.dto';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,body:unknown):T{const result=schema.safeParse(body);if(!result.success)throw new BadRequestException('Dados da tarefa inválidos');return result.data;}
@Controller('tasks')
@UseGuards(AuthGuard)
export class TasksController{
 constructor(private tasks:TasksService){}
 @Get() list(@Req() req:AuthRequest){return this.tasks.list(req.user.sub);}
 @Post() create(@Req() req:AuthRequest,@Body() body:unknown){return this.tasks.create(req.user.sub,parse(createTaskSchema,body));}
 @Patch(':id') update(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.tasks.update(req.user.sub,id,parse(updateTaskSchema,body));}
 @Patch(':id/status') status(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.tasks.status(req.user.sub,id,parse(statusSchema,body).status);}
 @Post(':id/subtasks') addSubtask(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.tasks.addSubtask(req.user.sub,id,parse(subtaskCreateSchema,body).title);}
 @Patch(':id/subtasks/:subId') updateSubtask(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Param('subId',ParseUUIDPipe) subId:string,@Body() body:unknown){return this.tasks.updateSubtask(req.user.sub,id,subId,parse(subtaskUpdateSchema,body));}
 @Delete(':id/subtasks/:subId') deleteSubtask(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Param('subId',ParseUUIDPipe) subId:string){return this.tasks.deleteSubtask(req.user.sub,id,subId);}
 @Delete(':id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.tasks.delete(req.user.sub,id);}
}
