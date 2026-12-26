import 'reflect-metadata';
import {Worker,UnrecoverableError} from 'bullmq';
import {PrismaService} from './prisma.service';
import {MailService} from './auth/mail.service';
import {NotificationsService} from './notifications/notifications.service';
import {connection,queue,mailQueue,reminderQueue,decryptToken,encryptToken} from './jobs/queues';
async function main(){
 if(process.env.WORKERS_ENABLED!=='true')throw Error('Configure WORKERS_ENABLED=true');
 encryptToken('probe','probe');
 const db=new PrismaService();await db.$connect();
 const mail=new MailService(),notifications=new NotificationsService(db),scheduler=queue(reminderQueue);
 await scheduler.waitUntilReady();
 await scheduler.upsertJobScheduler('minute-scan',{every:60000},{name:'scan',data:{},opts:{attempts:3,backoff:{type:'exponential',delay:5000},removeOnComplete:{count:100},removeOnFail:{count:100,age:86400}}});
 const email=new Worker(mailQueue,async job=>{
 const {digest,encrypted}=job.data as {digest:string;encrypted:string};
 if(!/^[a-f0-9]{64}$/.test(digest)||typeof encrypted!=='string')throw new UnrecoverableError('Invalid mail job');
 const entry=await db.accountToken.findUnique({where:{digest},include:{user:{select:{email:true,emailVerifiedAt:true,suspendedAt:true}}}});
 if(!entry||entry.expiresAt<=new Date()||entry.user.suspendedAt||entry.purpose==='verify'&&entry.user.emailVerifiedAt)return;
 if(entry.purpose!=='verify'&&entry.purpose!=='reset')throw new UnrecoverableError('Invalid purpose');
 const token=decryptToken(encrypted,digest);
 try{await mail.send(entry.user.email,entry.purpose==='verify'?'Confirme seu e-mail':'Redefina sua senha',entry.purpose==='verify'?'/verify-email':'/reset-password',token);}catch{throw Error('SMTP delivery failed');}
 },{connection:connection(true),concurrency:2});
 const reminder=new Worker(reminderQueue,async()=>{
 let cursor:string|undefined;do{
 const users=await db.user.findMany({where:{suspendedAt:null},select:{id:true},orderBy:{id:'asc'},take:100,...(cursor?{cursor:{id:cursor},skip:1}:{})});
 for(const user of users){await notifications.reminders(user.id,await notifications.preferences(user.id));}
 cursor=users.length===100?users[users.length-1].id:undefined;
 }while(cursor);
 },{connection:connection(true),concurrency:1});
 for(const w of [email,reminder]){w.on('error',()=>console.error('Worker connection error'));w.on('failed',()=>console.error('Job failed'));} 
 let stopping=false;const stop=async()=>{if(stopping)return;stopping=true;await Promise.all([email.close(),reminder.close()]);await scheduler.close();await db.$disconnect();};
 process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());console.log('Mente worker started');
}
main().catch(()=>{console.error('Worker startup failed');process.exit(1);});
