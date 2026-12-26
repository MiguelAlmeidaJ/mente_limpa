import { Controller, Post, Get, Body, Req, UseGuards, BadRequestException, HttpCode, Delete, Param, ParseUUIDPipe, NotFoundException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { loginSchema, registerSchema } from '../auth.dto';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { AuthGuard, type AuthRequest } from './auth.guard';
import { AccountService } from './account.service';
import { SessionStore } from './session.store';
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>, value:unknown):T {
 const result=schema.safeParse(value);
 if(!result.success) throw new BadRequestException('Dados inválidos');
 return result.data;
}
@Controller('auth')
export class AuthController {
 constructor(private auth:AuthService,private sessions:SessionStore,private accounts:AccountService){}
 @Post('register') @Throttle({default:{limit:5,ttl:60000}})
 register(@Body() body:unknown,@Req() req:AuthRequest){return this.auth.register(parse(registerSchema,body),req.headers['user-agent']||'');}
 @Post('login') @HttpCode(200) @Throttle({default:{limit:10,ttl:60000}})
 login(@Body() body:unknown,@Req() req:AuthRequest){return this.auth.login(parse(loginSchema,body),req.headers['user-agent']||'');}
 @Post('refresh') @HttpCode(200) @Throttle({default:{limit:30,ttl:60000}})
 refresh(@Body() body:unknown){return this.auth.refresh(parse(z.object({refreshToken:z.string().max(200)}).strict(),body).refreshToken);}
 @Post('revoke') @HttpCode(204)
 async revoke(@Body() body:unknown){await this.sessions.revokeRefresh(parse(z.object({refreshToken:z.string().max(200)}).strict(),body).refreshToken);}
 @Post('forgot-password') @HttpCode(200) @Throttle({default:{limit:3,ttl:60000}})
 forgot(@Body() body:unknown){return this.accounts.request(parse(z.object({email:z.string().trim().email().max(254).transform(v=>v.toLowerCase())}).strict(),body).email,'reset');}
 @Post('resend-verification') @HttpCode(200) @Throttle({default:{limit:3,ttl:60000}}) @UseGuards(AuthGuard)
 async resend(@Req() req:AuthRequest){const user=await this.auth.me(req.user.sub);return this.accounts.request(user.email,'verify');}
 @Post('verify-email') @HttpCode(200)
 verify(@Body() body:unknown){return this.accounts.verify(parse(z.object({token:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),body).token);}
 @Post('validate-reset') @HttpCode(200) @Throttle({default:{limit:20,ttl:60000}})
 validateReset(@Body() body:unknown){return this.accounts.validateReset(parse(z.object({token:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),body).token);}
 @Post('reset-password') @HttpCode(200)
 reset(@Body() body:unknown){const dto=parse(z.object({token:z.string().regex(/^[a-f0-9]{64}$/),password:z.string().min(12).max(128)}).strict(),body);return this.accounts.reset(dto.token,dto.password);}
 @Post('change-password') @HttpCode(200) @UseGuards(AuthGuard) @Throttle({default:{limit:5,ttl:60000}})
 change(@Req() req:AuthRequest,@Body() body:unknown){const dto=parse(z.object({currentPassword:z.string().min(12).max(128),password:z.string().min(12).max(128)}).strict(),body);return this.accounts.change(req.user.sub,dto.currentPassword,dto.password);}
 @Get('mfa-status') @UseGuards(AuthGuard)
 mfaStatus(@Req() req:AuthRequest){return this.auth.mfaStatus(req.user.sub);}
 @Post('mfa-setup') @HttpCode(200) @UseGuards(AuthGuard) @Throttle({default:{limit:5,ttl:60000}})
 setup(@Req() req:AuthRequest,@Body() body:unknown){const d=parse(z.object({password:z.string().min(12).max(128)}).strict(),body);return this.auth.beginMfa(req.user.sub,req.user.version,d.password);}
 @Post('mfa-enable') @HttpCode(200) @UseGuards(AuthGuard) @Throttle({default:{limit:5,ttl:60000}})
 enable(@Req() req:AuthRequest,@Body() body:unknown){const d=parse(z.object({password:z.string().min(12).max(128),setupToken:z.string().max(2000),code:z.string().regex(/^\d{6}$/)}).strict(),body);return this.auth.enableMfa(req.user.sub,req.user.version,d.setupToken,d.code,d.password);}
 @Post('mfa-disable') @HttpCode(200) @UseGuards(AuthGuard) @Throttle({default:{limit:5,ttl:60000}})
 disable(@Req() req:AuthRequest,@Body() body:unknown){const d=parse(z.object({password:z.string().min(12).max(128),code:z.string().trim().min(6).max(40)}).strict(),body);return this.auth.disableMfa(req.user.sub,req.user.version,d.password,d.code);}
 @Get('sessions') @UseGuards(AuthGuard)
 listSessions(@Req() req:AuthRequest){return this.sessions.list(req.user.sub+':'+req.user.version,req.user.jti);}
 @Get('security-history') @UseGuards(AuthGuard)
 history(@Req() req:AuthRequest){return this.auth.securityHistory(req.user.sub);}
 @Delete('sessions/others') @UseGuards(AuthGuard)
 async others(@Req() req:AuthRequest){const revoked=await this.sessions.revokeOthers(req.user.sub+':'+req.user.version,req.user.jti);if(revoked)await this.auth.record(req.user.sub,'SESSIONS_REVOKED');return {revoked};}
 @Delete('sessions/:id') @UseGuards(AuthGuard)
 async session(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){if(id===req.user.jti)throw new BadRequestException('Use sair da conta');if(!await this.sessions.revokeOwned(req.user.sub+':'+req.user.version,id))throw new NotFoundException('Sessão não encontrada');await this.auth.record(req.user.sub,'SESSION_REVOKED');return {ok:true};}
 @Get('me') @UseGuards(AuthGuard)
 me(@Req() req:AuthRequest){return this.auth.me(req.user.sub);}
 @Post('logout') @HttpCode(204) @UseGuards(AuthGuard)
 async logout(@Req() req:AuthRequest){await this.sessions.remove(req.user.jti);}
}
