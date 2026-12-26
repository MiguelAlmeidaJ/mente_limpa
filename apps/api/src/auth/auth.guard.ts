import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma.service';
import { SessionStore } from './session.store';
type Claims = {sub:string;jti:string;version:number};
export type AuthRequest = Request & {user:Claims};
@Injectable()
export class AuthGuard implements CanActivate {
 constructor(private jwt:JwtService,private sessions:SessionStore,private db:PrismaService){}
 async canActivate(context:ExecutionContext){
 const req=context.switchToHttp().getRequest<AuthRequest>();
 const [scheme,token]=req.headers.authorization?.split(' ')||[];
 if(scheme!=='Bearer'||!token)throw new UnauthorizedException();
 try{
 const claims=await this.jwt.verifyAsync<Claims>(token,{issuer:'mente-limpa',audience:'mente-client',algorithms:['HS256']});
 if(!claims.sub||!claims.jti||await this.sessions.get(claims.jti)!==claims.sub+':'+claims.version)throw new UnauthorizedException();
 const user=await this.db.user.findUnique({where:{id:claims.sub},select:{sessionVersion:true,suspendedAt:true}});
 if(!user||user.suspendedAt||user.sessionVersion!==claims.version)throw new UnauthorizedException();
 req.user=claims;return true;
 }catch{throw new UnauthorizedException();}
 }
}
