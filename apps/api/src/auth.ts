import { Injectable, Controller, Post, Get, Body, Req, UseGuards, CanActivate, ExecutionContext, UnauthorizedException, BadRequestException, ConflictException, OnModuleDestroy, HttpCode } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import * as argon2 from 'argon2';
import type { Request } from 'express';
import { PrismaService } from './prisma.service';
import { loginSchema, registerSchema, LoginDto, RegisterDto } from './auth.dto';
import { z } from 'zod';
const publicFields = {id:true,name:true,email:true,createdAt:true} as const;
type Claims = {sub:string;jti:string};
type AuthRequest = Request & {user:Claims};
function parse<T>(schema:z.ZodType<T,z.ZodTypeDef,unknown>, value:unknown):T {
 const result=schema.safeParse(value);
 if(!result.success) throw new BadRequestException('Dados inválidos');
 return result.data;
}
@Injectable()
export class SessionStore implements OnModuleDestroy {
 private readonly redis = new Redis(process.env.REDIS_URL!);
 async set(id:string,user:string){await this.redis.set('session:'+id,user,'EX',3600);}
 async get(id:string){return this.redis.get('session:'+id);}
 async remove(id:string){await this.redis.del('session:'+id);}
 async onModuleDestroy(){await this.redis.quit();}
}
@Injectable()
export class AuthService {
 constructor(private db:PrismaService,private jwt:JwtService,private sessions:SessionStore){}
 private async issue(id:string){
 const jti=randomUUID();
 const accessToken=await this.jwt.signAsync({sub:id,jti});
 await this.sessions.set(jti,id);
 return {accessToken};
 }
 async register(dto:RegisterDto){
 try {
 const user=await this.db.user.create({data:{name:dto.name,email:dto.email,passwordHash:await argon2.hash(dto.password,{type:argon2.argon2id})},select:publicFields});
 return this.issue(user.id);
 } catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==='P2002')throw new ConflictException('E-mail indisponível');throw e;}
 }
 async login(dto:LoginDto){
 const user=await this.db.user.findUnique({where:{email:dto.email}});
 if(!user || !await argon2.verify(user.passwordHash,dto.password)) throw new UnauthorizedException('Credenciais inválidas');
 return this.issue(user.id);
 }
 async me(id:string){const user=await this.db.user.findUnique({where:{id},select:publicFields});if(!user)throw new UnauthorizedException();return user;}
}
@Injectable()
export class AuthGuard implements CanActivate {
 constructor(private jwt:JwtService,private sessions:SessionStore){}
 async canActivate(context:ExecutionContext){
 const req=context.switchToHttp().getRequest<AuthRequest>();
 const [scheme,token]=req.headers.authorization?.split(' ')||[];
 if(scheme!=='Bearer'||!token)throw new UnauthorizedException();
 try{
 const claims=await this.jwt.verifyAsync<Claims>(token,{issuer:'mente-limpa',audience:'mente-client',algorithms:['HS256']});
 if(!claims.sub||!claims.jti||await this.sessions.get(claims.jti)!==claims.sub)throw new UnauthorizedException();
 req.user=claims;return true;
 }catch{throw new UnauthorizedException();}
 }
}
@Controller('auth')
export class AuthController {
 constructor(private auth:AuthService,private sessions:SessionStore){}
 @Post('register') @Throttle({default:{limit:5,ttl:60000}})
 register(@Body() body:unknown){return this.auth.register(parse(registerSchema,body));}
 @Post('login') @HttpCode(200) @Throttle({default:{limit:10,ttl:60000}})
 login(@Body() body:unknown){return this.auth.login(parse(loginSchema,body));}
 @Get('me') @UseGuards(AuthGuard)
 me(@Req() req:AuthRequest){return this.auth.me(req.user.sub);}
 @Post('logout') @HttpCode(204) @UseGuards(AuthGuard)
 async logout(@Req() req:AuthRequest){await this.sessions.remove(req.user.jti);}
}
