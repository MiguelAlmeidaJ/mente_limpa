import { Controller,Get,Post,Patch,Delete,Param,Body,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { TasksService } from './tasks.service';
import { createTaskSchema,updateTaskSchema,statusSchema } from './tasks.dto';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,body:unknown):T{const result=schema.safeParse(body);if(!result.success)throw new BadRequestException('Dados da tarefa inválidos');return result.data;}
@Controller('tasks')
@UseGuards(AuthGuard)
export class TasksController{
 constructor(private tasks:TasksService){}
 @Get() list(@Req() req:AuthRequest){return this.tasks.list(req.user.sub);}
 @Post() create(@Req() req:AuthRequest,@Body() body:unknown){return this.tasks.create(req.user.sub,parse(createTaskSchema,body));}
 @Patch(':id') update(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.tasks.update(req.user.sub,id,parse(updateTaskSchema,body));}
 @Patch(':id/status') status(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.tasks.status(req.user.sub,id,parse(statusSchema,body).status);}
 @Delete(':id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.tasks.delete(req.user.sub,id);}
}
