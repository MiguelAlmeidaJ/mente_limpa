import {Controller,Get,Query,Param,Req,UseGuards,BadRequestException,ParseUUIDPipe} from '@nestjs/common';
import {Throttle} from '@nestjs/throttler';
import {z} from 'zod';
import {AuthGuard,type AuthRequest} from '../auth/auth.guard';
import {SearchService} from './search.service';
const kind=z.enum(['tasks','events','groups','thoughts','people']);
const query=z.object({q:z.string().trim().min(2).max(100),scope:z.enum(['all','tasks','events','groups','thoughts','people']).default('all')}).strict();
@Controller('search')
@UseGuards(AuthGuard)
export class SearchController{
 constructor(private service:SearchService){}
 @Get() @Throttle({default:{limit:45,ttl:60000}}) search(@Req() req:AuthRequest,@Query() input:unknown){const parsed=query.safeParse(input);if(!parsed.success)throw new BadRequestException('Busca inválida');return this.service.search(req.user.sub,parsed.data.q,parsed.data.scope);}
 @Get(':kind/:id') detail(@Req() req:AuthRequest,@Param('kind') input:string,@Param('id',ParseUUIDPipe) id:string){const parsed=kind.safeParse(input);if(!parsed.success)throw new BadRequestException('Categoria inválida');return this.service.detail(req.user.sub,parsed.data,id);}
}
