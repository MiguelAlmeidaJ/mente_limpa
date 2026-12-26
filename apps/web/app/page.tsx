import { cookies } from 'next/headers';
import Dashboard from './dashboard';
import AuthForm from './auth-form';
import SessionRenewal from './session-renewal';

export default async function Home(){
 const jar=await cookies();
 const token=jar.get('mente_session')?.value;
 const hasRefresh=!!jar.get('mente_refresh')?.value;
 if(!token)return <main>{hasRefresh?<SessionRenewal/>:<AuthForm/>}</main>;
 const res=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'}).catch(()=>null);
 if(!res||(!res.ok&&res.status!==401))return <main>Serviço temporariamente indisponível. Tente novamente.</main>;
 if(res.status===401) return <main>{hasRefresh?<SessionRenewal/>:<AuthForm/>}</main>;
 const user=await res.json();
 return <><SessionRenewal background/><Dashboard name={user.name} email={user.email} verified={Boolean(user.emailVerifiedAt)} role={user.platformRole}/></>;
}
