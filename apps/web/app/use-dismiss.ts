'use client';
import {useEffect,type RefObject} from 'react';
export function useDismiss(open:boolean,root:RefObject<HTMLElement|null>,close:()=>void){
 useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))close();};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){close();root.current?.querySelector<HTMLButtonElement>('button')?.focus();}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[open,root,close]);
}
