import { cookies } from 'next/headers';
import Dashboard from './dashboard';
import AuthForm from './auth-form';

export default async function Home(){
 const token=(await cookies()).get('mente_session')?.value;
 if(!token)return <main><AuthForm/></main>;
 const res=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'}).catch(()=>null);
 if(!res||(!res.ok&&res.status!==401))return <main>Serviço temporariamente indisponível. Tente novamente.</main>;
 if(res.status===401) return <main><AuthForm/></main>;
 const user=await res.json();
 return <Dashboard name={user.name} email={user.email}/>;
}
