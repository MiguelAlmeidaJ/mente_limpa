import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service';
import type { LoginDto, RegisterDto } from '../auth.dto';
import { SessionStore } from './session.store';
const publicFields = {id:true,name:true,email:true,createdAt:true} as const;
@Injectable()
export class AuthService {
 constructor(private db:PrismaService,private jwt:JwtService,private sessions:SessionStore){}
 private async issue(id:string){
 const jti=randomUUID();
 const accessToken=await this.jwt.signAsync({sub:id,jti});
 const refreshToken=await this.sessions.set(jti,id);
 return {accessToken,refreshToken};
 }
 async refresh(token:string){
 const session=await this.sessions.rotate(token);
 if(!session)throw new UnauthorizedException('Sessão inválida');
 const accessToken=await this.jwt.signAsync({sub:session.user,jti:session.id});
 return {accessToken,refreshToken:session.refreshToken};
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
