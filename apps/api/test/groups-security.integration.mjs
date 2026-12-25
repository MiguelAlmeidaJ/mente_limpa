import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
const db=new PrismaClient();
const base=process.env.TEST_API_URL||'http://localhost:3001/api/v1';
const call=(path,method='GET',body,token)=>fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
test('reset de uso único e isolamento de grupos',async()=>{
 const users=[];
 let groupId;
 try{
 for(let i=0;i<2;i++){
 const email=randomUUID()+'@example.test';
 const r=await call('/auth/register','POST',{name:'Teste grupo '+i,email,password:'Initial-password-123!'});
 assert.equal(r.status,201);
 const auth=await r.json();
 const profile=await call('/auth/me','GET',undefined,auth.accessToken);
 assert.equal(profile.status,200);
 users.push({...auth,...await profile.json()});
 }
 const [owner,outsider]=users;
 const group={name:'Casa de teste',description:'Privado',kind:'HOME'};
 const created=await call('/groups','POST',group,owner.accessToken);
 assert.equal(created.status,201);
 groupId=(await created.json()).id;
 const list=await call('/groups','GET',undefined,owner.accessToken);
 assert.equal(list.status,200);
 assert.equal((await list.json()).find(g=>g.id===groupId).role,'ADMIN');
 assert.equal((await call('/groups/'+groupId,'GET',undefined,outsider.accessToken)).status,404);
 assert.equal((await call('/groups/'+groupId,'PUT',group,outsider.accessToken)).status,404);
 assert.equal((await call('/groups/'+groupId+'/invitations','POST',undefined,outsider.accessToken)).status,404);
 const invited=await call('/groups/'+groupId+'/invitations','POST',undefined,owner.accessToken);
 assert.equal(invited.status,201);
 const invite=await invited.json();
 assert.equal((await call('/groups/join','POST',{code:invite.code},outsider.accessToken)).status,200);
 assert.equal((await call('/groups/join','POST',{code:invite.code},outsider.accessToken)).status,400);
 assert.equal((await call('/groups/'+groupId+'/invitations','GET',undefined,outsider.accessToken)).status,403);
 assert.equal((await call('/groups/'+groupId,'GET',undefined,outsider.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId,'PUT',group,outsider.accessToken)).status,403);
 assert.equal((await call('/groups/'+groupId,'PUT',{...group,name:'Casa atualizada'},owner.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId+'/leave','POST',undefined,owner.accessToken)).status,409);
 assert.equal((await call('/groups/'+groupId+'/members/'+outsider.id,'DELETE',undefined,owner.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId,'GET',undefined,outsider.accessToken)).status,404);
 const nextInvite=await (await call('/groups/'+groupId+'/invitations','POST',undefined,owner.accessToken)).json();
 assert.equal((await call('/groups/'+groupId+'/invitations/'+nextInvite.id,'DELETE',undefined,owner.accessToken)).status,200);
 assert.equal((await call('/groups/join','POST',{code:nextInvite.code},outsider.accessToken)).status,400);
 const fresh=await (await call('/groups/'+groupId+'/invitations','POST',undefined,owner.accessToken)).json();
 assert.equal((await call('/groups/join','POST',{code:fresh.code},outsider.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId+'/transfer/'+outsider.id,'POST',undefined,owner.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId,'PUT',group,owner.accessToken)).status,403);
 assert.equal((await call('/groups/'+groupId+'/leave','POST',undefined,owner.accessToken)).status,200);
 assert.equal((await call('/groups/'+groupId,'DELETE',undefined,outsider.accessToken)).status,200);
 const token=randomBytes(32).toString('hex');
 const digest=createHash('sha256').update(token).digest('hex');
 await db.accountToken.create({data:{userId:owner.id,purpose:'reset',digest,expiresAt:new Date(Date.now()+60000)}});
 assert.equal((await call('/auth/validate-reset','POST',{token})).status,200);
 const attempts=await Promise.all([call('/auth/reset-password','POST',{token,password:'New-password-12345!'}),call('/auth/reset-password','POST',{token,password:'New-password-12345!'})]);
 assert.deepEqual(attempts.map(r=>r.status).sort(),[200,400]);
 assert.equal((await call('/auth/validate-reset','POST',{token})).status,400);
 assert.equal((await call('/auth/reset-password','POST',{token,password:'Another-password-123!'})).status,400);
 assert.equal((await call('/auth/me','GET',undefined,owner.accessToken)).status,401);
 assert.equal((await call('/auth/login','POST',{email:owner.email,password:'New-password-12345!'})).status,200);
 }finally{
 if(groupId)await db.group.deleteMany({where:{id:groupId}});
 await db.user.deleteMany({where:{id:{in:users.map(u=>u.id)}}});
 await db.$disconnect();
 }
});
