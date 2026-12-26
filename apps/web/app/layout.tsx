import type { ReactNode } from 'react';
import './globals.scss';
export const metadata={title:'Mente Limpa',description:'Organização pessoal, tarefas, agenda e colaboração.',robots:{index:false,follow:false}};
export default function Layout({children}:{children:ReactNode}){return <html lang="pt-BR" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('mente-theme');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:'system'}catch(e){document.documentElement.dataset.theme='system'}"}}/></head><body>{children}</body></html>;}
