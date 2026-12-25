'use client';
import {useEffect,useState} from 'react';
import {FiSun,FiMoon,FiMonitor} from 'react-icons/fi';
type Theme='light'|'dark'|'system';
export default function ThemeControl(){
 const [theme,setTheme]=useState<Theme>('system');
 useEffect(()=>{
 const sync=()=>{let value:Theme='system';try{const saved=localStorage.getItem('mente-theme');if(saved==='light'||saved==='dark')value=saved;}catch{} document.documentElement.dataset.theme=value;setTheme(value);};
 sync();window.addEventListener('storage',sync);window.addEventListener('mente-theme-change',sync);
 return()=>{window.removeEventListener('storage',sync);window.removeEventListener('mente-theme-change',sync);};
 },[]);
 function change(value:Theme){try{localStorage.setItem('mente-theme',value);}catch{}window.dispatchEvent(new Event('mente-theme-change'));document.documentElement.dataset.theme=value;setTheme(value);}
 return <div className="theme-control" role="group" aria-label="Aparência">{([{value:'light',label:'Claro',Icon:FiSun},{value:'dark',label:'Escuro',Icon:FiMoon},{value:'system',label:'Sistema',Icon:FiMonitor}] as const).map(({value,label,Icon})=><button key={value} type="button" aria-pressed={theme===value} aria-label={label} title={label} onClick={()=>change(value)}><Icon aria-hidden/></button>)}</div>;
}
