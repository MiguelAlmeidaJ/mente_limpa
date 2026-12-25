import { Controller, Post, Get, Body, Req, UseGuards, BadRequestException, HttpCode } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { loginSchema, registerSchema } from '../auth.dto';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { AuthGuard, type AuthRequest } from './auth.guard';
import { SessionStore } from './session.store';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>, value:unknown):T {
 const result=schema.safeParse(value);
 if(!result.success) throw new BadRequestException('Dados inválidos');
 return result.data;
}
@Controller('auth')
export class AuthController {
 constructor(private auth:AuthService,private sessions:SessionStore){}
 @Post('register') @Throttle({default:{limit:5,ttl:60000}})
 register(@Body() body:unknown){return this.auth.register(parse(registerSchema,body));}
 @Post('login') @HttpCode(200) @Throttle({default:{limit:10,ttl:60000}})
 login(@Body() body:unknown){return this.auth.login(parse(loginSchema,body));}
 @Post('refresh') @HttpCode(200) @Throttle({default:{limit:30,ttl:60000}})
 refresh(@Body() body:unknown){return this.auth.refresh(parse(z.object({refreshToken:z.string().max(200)}).strict(),body).refreshToken);}
 @Post('revoke') @HttpCode(204)
 async revoke(@Body() body:unknown){await this.sessions.revokeRefresh(parse(z.object({refreshToken:z.string().max(200)}).strict(),body).refreshToken);}
 @Get('me') @UseGuards(AuthGuard)
 me(@Req() req:AuthRequest){return this.auth.me(req.user.sub);}
 @Post('logout') @HttpCode(204) @UseGuards(AuthGuard)
 async logout(@Req() req:AuthRequest){await this.sessions.remove(req.user.jti);}
}
