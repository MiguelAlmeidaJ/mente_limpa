import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';
@Injectable()
export class MailService {
 async send(to:string,subject:string,path:string,token:string){
  const host=process.env.SMTP_HOST || '127.0.0.1';
  const port=Number(process.env.SMTP_PORT || 1025);
  const transport=nodemailer.createTransport({host,port,secure:process.env.SMTP_SECURE==='true',requireTLS:process.env.NODE_ENV==='production'&&process.env.SMTP_SECURE!=='true',auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined,connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000});
  const url=new URL(path,process.env.WEB_ORIGIN || 'http://localhost:3000');
  url.hash=new URLSearchParams({token}).toString();
  await transport.sendMail({from:process.env.SMTP_FROM || 'Mente Limpa <no-reply@mente.local>',to,subject,text:subject+'\n\n'+url.toString()+'\n\nSe não solicitou esta ação, ignore esta mensagem.'});
 }
}
