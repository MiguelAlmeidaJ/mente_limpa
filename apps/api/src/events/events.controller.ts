import { Controller,Get,Post,Put,Delete,Param,Body,Query,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { EventsService } from './events.service';
import { eventSchema,editEventSchema,rangeSchema } from './events.dto';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,body:unknown):T{const r=schema.safeParse(body);if(!r.success)throw new BadRequestException('Dados ou intervalo inválidos');return r.data;}
@Controller('events')
@UseGuards(AuthGuard)
export class EventsController{
 constructor(private events:EventsService){}
 @Get() list(@Req() req:AuthRequest,@Query() query:unknown){const range=parse(rangeSchema,query);return this.events.list(req.user.sub,range.from,range.to);}
 @Post() create(@Req() req:AuthRequest,@Body() body:unknown){return this.events.create(req.user.sub,parse(eventSchema,body));}
 @Put(':id') update(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.events.update(req.user.sub,id,parse(editEventSchema,body));}
 @Delete(':id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.events.delete(req.user.sub,id);}
}
