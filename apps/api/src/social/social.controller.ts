import { Controller,Get,Post,Put,Delete,Param,Body,Query,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { SocialService } from './social.service';
import { profileSchema,thoughtSchema,feedSchema,searchSchema } from './social.dto';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>,body:unknown):T{const r=schema.safeParse(body);if(!r.success)throw new BadRequestException('Dados inválidos');return r.data;}
@Controller('social')
@UseGuards(AuthGuard)
export class SocialController {
 constructor(private social:SocialService){}
 @Get('me') me(@Req() req:AuthRequest){return this.social.me(req.user.sub);}
 @Put('me') profile(@Req() req:AuthRequest,@Body() body:unknown){return this.social.profile(req.user.sub,parse(profileSchema,body));}
 @Get('people') people(@Req() req:AuthRequest,@Query() query:unknown){return this.social.search(req.user.sub,parse(searchSchema,query).q);}
 @Put('following/:id') follow(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.follow(req.user.sub,id);}
 @Delete('following/:id') unfollow(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.unfollow(req.user.sub,id);}
 @Get('thoughts') feed(@Req() req:AuthRequest,@Query() query:unknown){return this.social.feed(req.user.sub,parse(feedSchema,query));}
 @Post('thoughts') create(@Req() req:AuthRequest,@Body() body:unknown){return this.social.create(req.user.sub,parse(thoughtSchema,body));}
 @Put('thoughts/:id/like') like(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.like(req.user.sub,id,true);}
 @Delete('thoughts/:id/like') unlike(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.like(req.user.sub,id,false);}
 @Delete('thoughts/:id') delete(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.social.delete(req.user.sub,id);}
}
