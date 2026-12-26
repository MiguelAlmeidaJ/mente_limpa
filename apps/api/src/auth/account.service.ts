import { Injectable, BadRequestException, UnauthorizedException, Logger } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma.service';
import {enqueueMail} from '../jobs/queues';
import { MailService } from './mail.service';
const digest=(token:string)=>createHash('sha256').update(token).digest('hex');
type Purpose='verify'|'reset';
@Injectable()
export class AccountService {
 private readonly logger=new Logger(AccountService.name);
 constructor(private db:PrismaService,private mail:MailService){}
 private async send(user:{id:string;email:string},purpose:Purpose){
  const token=randomBytes(32).toString('hex');
  const data={digest:digest(token),expiresAt:new Date(Date.now()+(purpose==='verify'?86400000:1800000))};
  await this.db.accountToken.upsert({where:{userId_purpose:{userId:user.id,purpose}},create:{...data,userId:user.id,purpose},update:data});
  try{if(process.env.WORKERS_ENABLED==='true')await enqueueMail(token,data.digest);else await this.mail.send(user.email,purpose==='verify'?'Confirme seu e-mail':'Redefina sua senha',purpose==='verify'?'/verify-email':'/reset-password',token);}
  catch{this.logger.warn('Falha no envio de mensagem de segurança');}
 }
 async request(email:string,purpose:Purpose){
  const user=await this.db.user.findUnique({where:{email}});
  if(user&&(purpose==='reset'||!user.emailVerifiedAt))await this.send(user,purpose);
  return {message:'Se a conta estiver elegível, enviaremos um e-mail.'};
 }
 async verify(token:string){
  await this.db.$transaction(async tx=>{
   const entry=await tx.accountToken.findUnique({where:{digest:digest(token)}});
   if(!entry||entry.purpose!=='verify'||entry.expiresAt<=new Date())throw new BadRequestException('Link inválido ou expirado');
   const used=await tx.accountToken.deleteMany({where:{id:entry.id,digest:entry.digest,purpose:entry.purpose,expiresAt:{gt:new Date()}}});
   if(used.count!==1)throw new BadRequestException('Link inválido ou expirado');
   await tx.user.update({where:{id:entry.userId},data:{emailVerifiedAt:new Date()}});
   await tx.securityEvent.create({data:{userId:entry.userId,kind:'EMAIL_VERIFIED'}});
  });
  return {ok:true};
 }
 async validateReset(token:string){
  const entry=await this.db.accountToken.findUnique({where:{digest:digest(token)}});
  if(!entry||entry.purpose!=='reset'||entry.expiresAt<=new Date())throw new BadRequestException('Link inválido ou expirado');
  return {ok:true};
 }
 async reset(token:string,password:string){
  const entry=await this.db.accountToken.findUnique({where:{digest:digest(token)}});
  if(!entry||entry.purpose!=='reset'||entry.expiresAt<=new Date())throw new BadRequestException('Link inválido ou expirado');
  const passwordHash=await argon2.hash(password,{type:argon2.argon2id});
  await this.db.$transaction(async tx=>{
   const used=await tx.accountToken.deleteMany({where:{id:entry.id,digest:entry.digest,purpose:entry.purpose,expiresAt:{gt:new Date()}}});
   if(used.count!==1)throw new BadRequestException('Link inválido ou expirado');
   await tx.user.update({where:{id:entry.userId},data:{passwordHash,sessionVersion:{increment:1}}});
   await tx.securityEvent.create({data:{userId:entry.userId,kind:'PASSWORD_RESET'}});
  });
  return {ok:true};
 }
 async change(id:string,current:string,password:string){
  const user=await this.db.user.findUnique({where:{id}});
  if(!user||!await argon2.verify(user.passwordHash,current))throw new UnauthorizedException('Senha atual inválida');
  const passwordHash=await argon2.hash(password,{type:argon2.argon2id});
  await this.db.$transaction(async tx=>{
   const updated=await tx.user.updateMany({where:{id,sessionVersion:user.sessionVersion},data:{passwordHash,sessionVersion:{increment:1}}});
   if(updated.count!==1)throw new UnauthorizedException('Sessão inválida');
   await tx.accountToken.deleteMany({where:{userId:id,purpose:'reset'}});
   await tx.securityEvent.create({data:{userId:id,kind:'PASSWORD_CHANGED'}});
  });
  return {ok:true};
 }
}
