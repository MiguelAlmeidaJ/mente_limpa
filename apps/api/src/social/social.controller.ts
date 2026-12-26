import { Controller,Get,Post,Put,Delete,Param,Body,Query,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import {Throttle} from '@nestjs/throttler';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { SocialService } from './social.service';
import { profileSchema,thoughtSchema,feedSchema,searchSchema } from './social.dto';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,body:unknown):T{const r=schema.safeParse(body);if(!r.success)throw new BadRequestException('Dados inválidos');return r.data;}
@Controller('social')
@UseGuards(AuthGuard)
export class SocialController {
 constructor(private social:SocialService){}
 @Get('blocks') blocks(@Req() req:AuthRequest){return this.social.blocks(req.user.sub);}
 @Put('blocks/:id') block(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.block(req.user.sub,id);}
 @Delete('blocks/:id') unblock(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.unblock(req.user.sub,id);}
 @Post('thoughts/:id/report') @Throttle({default:{limit:10,ttl:60000}}) report(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() body:unknown){return this.social.report(req.user.sub,id,parse(z.object({reason:z.enum(['SPAM','HARASSMENT','OTHER'])}).strict(),body).reason);}
 @Get('me') me(@Req() req:AuthRequest){return this.social.me(req.user.sub);}
 @Put('me') profile(@Req() req:AuthRequest,@Body() body:unknown){return this.social.profile(req.user.sub,parse(profileSchema,body));}
 @Put('identity') identity(@Req() req:AuthRequest,@Body() body:unknown){
 const schema=z.object({name:z.string().trim().min(2).max(100),avatar:z.string().max(180000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).nullable(),discoverable:z.boolean(),showConnections:z.boolean()}).strict();
 const data=parse(schema,body);
 if(data.avatar){const bytes=Buffer.from(data.avatar.split(',')[1],'base64');if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)throw new BadRequestException('Imagem JPEG inválida');}
 return this.social.identity(req.user.sub,data);
 }
 @Get('people/:id') person(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.person(req.user.sub,id);}
 @Get('people/:id/connections') connections(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() input:unknown){const q=parse(z.object({direction:z.enum(['followers','following']),offset:z.coerce.number().int().min(0).max(3000).default(0)}).strict(),input);return this.social.connections(req.user.sub,id,q.direction,q.offset);}
 @Delete('followers/:id') removeFollower(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.removeFollower(req.user.sub,id);}
 @Get('people') people(@Req() req:AuthRequest,@Query() query:unknown){return this.social.search(req.user.sub,parse(searchSchema,query).q);}
 @Put('following/:id') follow(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.follow(req.user.sub,id);}
 @Delete('following/:id') unfollow(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.unfollow(req.user.sub,id);}
 @Get('thoughts') feed(@Req() req:AuthRequest,@Query() query:unknown){return this.social.feed(req.user.sub,parse(feedSchema,query));}
 @Post('thoughts') create(@Req() req:AuthRequest,@Body() body:unknown){return this.social.create(req.user.sub,parse(thoughtSchema,body));}
 @Put('thoughts/:id/like') like(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.like(req.user.sub,id,true);}
 @Delete('thoughts/:id/like') unlike(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.like(req.user.sub,id,false);}
 @Delete('thoughts/:id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.delete(req.user.sub,id);}
}
