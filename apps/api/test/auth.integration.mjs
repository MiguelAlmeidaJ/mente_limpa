import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.TEST_API_URL || 'http://localhost:3001/api/v1';
const call=(path,method='GET',body,token)=>fetch(base+'/auth/'+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
const existingEmail=randomUUID()+'@example.test';
test('cadastro, login, perfil e revogação',async()=>{
 const email=existingEmail, password='Test-password-123!';
 assert.equal((await call('me')).status,401);
 assert.equal((await call('register','POST',{email:'invalid',password:'x'})).status,400);
 const registered=await call('register','POST',{name:'Teste',email,password});assert.equal(registered.status,201);
 const {accessToken}=await registered.json();assert.ok(accessToken);
 const profile=await call('me','GET',undefined,accessToken);assert.equal(profile.status,200);const user=await profile.json();assert.equal(user.email,email);assert.equal('passwordHash' in user,false);
 assert.equal((await call('register','POST',{name:'Teste',email,password})).status,409);
 assert.equal((await call('login','POST',{email,password:'incorrect-password'})).status,401);
 const login=await call('login','POST',{email,password});assert.equal(login.status,200);const second=(await login.json()).accessToken;
 assert.equal((await call('logout','POST',undefined,accessToken)).status,204);
 assert.equal((await call('me','GET',undefined,accessToken)).status,401);
 assert.equal((await call('me','GET',undefined,second)).status,200);
 await call('logout','POST',undefined,second);
});

test('rotação de refresh e revogação',async()=>{
 const email=randomUUID()+'@example.test';
 const registered=await call('register','POST',{name:'Teste refresh',email,password:'Test-password-123!'});assert.equal(registered.status,201);
 const initial=await registered.json();assert.ok(initial.refreshToken);
 const response=await call('refresh','POST',{refreshToken:initial.refreshToken});assert.equal(response.status,200);
 const next=await response.json();assert.notEqual(next.refreshToken,initial.refreshToken);
 assert.equal((await call('refresh','POST',{refreshToken:initial.refreshToken})).status,401);
 assert.equal((await call('me','GET',undefined,next.accessToken)).status,200);
 assert.equal((await call('revoke','POST',{refreshToken:next.refreshToken})).status,204);
 assert.equal((await call('refresh','POST',{refreshToken:next.refreshToken})).status,401);
 assert.equal((await call('me','GET',undefined,next.accessToken)).status,401);
});

test('sessões: isolamento, revogação remota e histórico',async()=>{
 const email=randomUUID()+'@example.test',password='Test-password-123!';
 const registered=await call('register','POST',{name:'Sessões',email,password});assert.equal(registered.status,201);const a=await registered.json();
 const b=await (await call('login','POST',{email,password})).json();
 const c=await (await call('login','POST',{email,password})).json();
 const listed=await call('sessions','GET',undefined,a.accessToken);assert.equal(listed.status,200);
 const sessions=await listed.json();assert.equal(sessions.length,3);assert.equal(sessions.filter(s=>s.current).length,1);assert.ok(sessions.every(s=>!('refresh' in s)));
 const otherResponse=await call('login','POST',{email:existingEmail,password});assert.equal(otherResponse.status,200);const other=await otherResponse.json();
 const id=b.refreshToken.split('.')[0];
 assert.equal((await call('sessions/'+id,'DELETE',undefined,other.accessToken)).status,404);
 assert.equal((await call('sessions/'+id,'DELETE',undefined,a.accessToken)).status,200);
 assert.equal((await call('me','GET',undefined,b.accessToken)).status,401);
 assert.equal((await call('refresh','POST',{refreshToken:b.refreshToken})).status,401);
 assert.equal((await call('sessions/others','DELETE',undefined,a.accessToken)).status,200);
 assert.equal((await call('me','GET',undefined,c.accessToken)).status,401);
 assert.equal((await call('me','GET',undefined,a.accessToken)).status,200);
 const history=await (await call('security-history','GET',undefined,a.accessToken)).json();assert.ok(history.some(h=>h.kind==='SESSION_REVOKED'));assert.ok(history.some(h=>h.kind==='SESSIONS_REVOKED'));
});
