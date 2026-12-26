import {Controller,Get,Patch,UseGuards,Req,Query,Param,Body,ParseUUIDPipe,BadRequestException} from '@nestjs/common';
import {z} from 'zod';
import {AuthGuard,type AuthRequest} from '../auth/auth.guard';
import {AdminService} from './admin.service';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,value:unknown):T{const r=schema.safeParse(value);if(!r.success)throw new BadRequestException('Dados inválidos');return r.data;}
const pagination=z.object({offset:z.coerce.number().int().min(0).max(10000).default(0)}).strict();
const reason=z.string().trim().min(5).max(300);
@Controller('admin')
@UseGuards(AuthGuard)
export class AdminController{
 constructor(private service:AdminService){}
 @Get('overview') overview(@Req() r:AuthRequest){return this.service.overview(r.user.sub);}
 @Get('users') users(@Req() r:AuthRequest,@Query() q:unknown){return this.service.users(r.user.sub,parse(pagination,q).offset);}
 @Get('reports') reports(@Req() r:AuthRequest,@Query() q:unknown){return this.service.reports(r.user.sub,parse(pagination,q).offset);}
 @Get('audit') audit(@Req() r:AuthRequest,@Query() q:unknown){return this.service.audit(r.user.sub,parse(pagination,q).offset);}
 @Get('metrics') metrics(@Req() r:AuthRequest){return this.service.metrics(r.user.sub);}
 @Get('health') health(@Req() r:AuthRequest){return this.service.health(r.user.sub);}
 @Patch('users/:id') suspend(@Req() r:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() b:unknown){const v=parse(z.object({suspend:z.boolean(),reason}).strict(),b);return this.service.suspend(r.user.sub,id,v.suspend,v.reason);}
 @Patch('reports/:id') review(@Req() r:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() b:unknown){const v=parse(z.object({decision:z.enum(['DISMISSED','UPHELD']),reason}).strict(),b);return this.service.review(r.user.sub,id,v.decision,v.reason);}
}
