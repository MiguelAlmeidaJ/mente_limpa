'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
export default function Logout(){const router=useRouter();const [error,setError]=useState('');return <><button onClick={async()=>{try{const res=await fetch('/api/auth/logout',{method:'POST'});if(!res.ok)throw Error();router.refresh();}catch{setError('Não foi possível sair.');}}}>Sair</button>{error&&<p role="alert">{error}</p>}</>;}
