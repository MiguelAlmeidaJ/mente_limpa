import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import {base32,seal,unseal,match,recoveryDigest,recoveryCodes} from './totp';
import { randomUUID,randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service';
import type { LoginDto, RegisterDto } from '../auth.dto';
import { AccountService } from './account.service';
import { SessionStore } from './session.store';
const publicFields = {id:true,name:true,email:true,createdAt:true,emailVerifiedAt:true,sessionVersion:true,platformRole:true,suspendedAt:true} as const;
@Injectable()
export class AuthService {
 constructor(private db:PrismaService,private jwt:JwtService,private sessions:SessionStore,private accounts:AccountService){}
 private async issue(id:string,version:number,agent:string,kind:string){
 const jti=randomUUID();
 const accessToken=await this.jwt.signAsync({sub:id,jti,version});
 const refreshToken=await this.sessions.set(jti,id+':'+version,agent);
 try{await this.db.securityEvent.create({data:{userId:id,kind}});}catch(e){await this.sessions.remove(jti);throw e;}
 return {accessToken,refreshToken};
 }
 async refresh(token:string){
 const session=await this.sessions.rotate(token);
 if(!session)throw new UnauthorizedException('Sessão inválida');
 const [id,version]=session.user.split(':');
 const user=await this.db.user.findUnique({where:{id}});
 if(!user||user.suspendedAt||String(user.sessionVersion)!==version){await this.sessions.remove(session.id);throw new UnauthorizedException('Sessão inválida');}
 const accessToken=await this.jwt.signAsync({sub:id,jti:session.id,version:user.sessionVersion});
 return {accessToken,refreshToken:session.refreshToken};
 }
 async register(dto:RegisterDto,agent=''){
 try {
 const user=await this.db.user.create({data:{name:dto.name,email:dto.email,passwordHash:await argon2.hash(dto.password,{type:argon2.argon2id})},select:publicFields});
 await this.accounts.request(user.email,'verify');
 return this.issue(user.id,user.sessionVersion,agent,'REGISTER');
 } catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError && e.code==='P2002')throw new ConflictException('E-mail indisponível');throw e;}
 }
 async login(dto:LoginDto,agent=''){
 const user=await this.db.user.findUnique({where:{email:dto.email}});
 if(!user || user.suspendedAt || !await argon2.verify(user.passwordHash,dto.password)) throw new UnauthorizedException('Credenciais inválidas');
 if(user.totpSecret){
 if(!dto.code)throw new UnauthorizedException('MFA_REQUIRED');
 await this.db.$transaction(async tx=>{
 const current=await tx.user.findUnique({where:{id:user.id}});
 if(!current||current.suspendedAt||current.sessionVersion!==user.sessionVersion||current.totpSecret!==user.totpSecret)throw new UnauthorizedException('Credenciais inválidas');
 await this.consume(tx,current,dto.code!);
 });
 }
 return this.issue(user.id,user.sessionVersion,agent,'LOGIN');
 }
 private async consume(tx:Prisma.TransactionClient,user:{id:string;sessionVersion:number;totpSecret:string|null;totpLastStep:bigint},code:string){
 if(!user.totpSecret)throw new UnauthorizedException('Código inválido');
 if(/^\d{6}$/.test(code)){
 const step=match(unseal(user.totpSecret,user.id),code);
 if(step===null||step<=user.totpLastStep)throw new UnauthorizedException('Código inválido ou utilizado');
 const changed=await tx.user.updateMany({where:{id:user.id,sessionVersion:user.sessionVersion,totpSecret:user.totpSecret,totpLastStep:{lt:step}},data:{totpLastStep:step}});
 if(changed.count!==1)throw new UnauthorizedException('Código inválido ou utilizado');
 }else{
 const locked=await tx.$queryRaw<{id:string}[]> `SELECT id FROM "User" WHERE id=${user.id} AND "sessionVersion"=${user.sessionVersion} AND "totpSecret"=${user.totpSecret} FOR UPDATE`;
 if(!locked.length)throw new UnauthorizedException('Sessão inválida');
 const used=await tx.recoveryCode.deleteMany({where:{userId:user.id,digest:recoveryDigest(code)}});
 if(used.count!==1)throw new UnauthorizedException('Código inválido ou utilizado');
 }
 }
 async mfaStatus(id:string){const u=await this.db.user.findUniqueOrThrow({where:{id},select:{totpSecret:true,_count:{select:{recoveryCodes:true}}}});return {enabled:!!u.totpSecret,recoveryRemaining:u._count.recoveryCodes,available:/^[a-fA-F0-9]{64}$/.test(process.env.MFA_ENCRYPTION_KEY||'')};}
 async beginMfa(id:string,version:number,password:string){
 const u=await this.db.user.findUnique({where:{id}});
 if(!u||u.suspendedAt||u.sessionVersion!==version||!await argon2.verify(u.passwordHash,password))throw new UnauthorizedException('Senha inválida');
 if(u.totpSecret)throw new BadRequestException('Proteção já ativada');
 const secret=randomBytes(20),setupToken=await this.jwt.signAsync({sub:id,version,setup:seal(secret,id),purpose:'mfa-setup'},{expiresIn:'5m',audience:'mente-mfa-setup'});
 return {secret:base32(secret),setupToken};
 }
 async enableMfa(id:string,version:number,setupToken:string,code:string,password:string){
 let setup:{sub:string;version:number;setup:string;purpose:string};try{setup=await this.jwt.verifyAsync(setupToken,{issuer:'mente-limpa',audience:'mente-mfa-setup',algorithms:['HS256']});}catch{throw new BadRequestException('Configuração expirada');}
 if(setup.sub!==id||setup.version!==version||setup.purpose!=='mfa-setup')throw new BadRequestException('Configuração inválida');
 const step=match(unseal(setup.setup,id),code);if(step===null)throw new BadRequestException('Código inválido');
 const u=await this.db.user.findUnique({where:{id}});if(!u||u.suspendedAt||u.sessionVersion!==version||!await argon2.verify(u.passwordHash,password))throw new UnauthorizedException('Senha inválida');
 const codes=recoveryCodes();
 await this.db.$transaction(async tx=>{const updated=await tx.user.updateMany({where:{id,sessionVersion:version,totpSecret:null,suspendedAt:null},data:{totpSecret:setup.setup,totpLastStep:step,sessionVersion:{increment:1}}});if(!updated.count)throw new BadRequestException('Configuração inválida');
 await tx.recoveryCode.createMany({data:codes.map(c=>({userId:id,digest:recoveryDigest(c)}))});
 await tx.securityEvent.create({data:{userId:id,kind:'MFA_ENABLED'}});
 });
 return {codes};
 }
 async disableMfa(id:string,version:number,password:string,code:string){
 const u=await this.db.user.findUnique({where:{id}});if(!u||u.suspendedAt||u.sessionVersion!==version||!u.totpSecret||!await argon2.verify(u.passwordHash,password))throw new UnauthorizedException('Credenciais inválidas');
 await this.db.$transaction(async tx=>{await this.consume(tx,u,code);const changed=await tx.user.updateMany({where:{id,sessionVersion:version,totpSecret:u.totpSecret},data:{totpSecret:null,totpLastStep:-1n,sessionVersion:{increment:1}}});if(!changed.count)throw new UnauthorizedException('Sessão inválida');await tx.recoveryCode.deleteMany({where:{userId:id}});await tx.securityEvent.create({data:{userId:id,kind:'MFA_DISABLED'}});});return {ok:true};
 }
 async securityHistory(id:string){return this.db.securityEvent.findMany({where:{userId:id},select:{id:true,kind:true,createdAt:true},orderBy:[{createdAt:'desc'},{id:'desc'}],take:50});}
 async record(id:string,kind:string){await this.db.securityEvent.create({data:{userId:id,kind}});}
 async me(id:string){const user=await this.db.user.findUnique({where:{id},select:publicFields});if(!user)throw new UnauthorizedException();return {id:user.id,name:user.name,email:user.email,createdAt:user.createdAt,emailVerifiedAt:user.emailVerifiedAt,platformRole:user.platformRole};}
}
