'use client';
import {useState,type ReactNode,type MouseEventHandler} from 'react';

/** Preserve the disclosure state while avoiding construction of hidden, read-only content. */
export function DeferredDetails({summary,children,className,onClick}:{summary:ReactNode;children:()=>ReactNode;className?:string;onClick?:MouseEventHandler<HTMLDetailsElement>}){
  const [expanded,setExpanded]=useState(false);
  return <details className={className} onClick={onClick} onToggle={event=>setExpanded(event.currentTarget.open)}>
    <summary>{summary}</summary>
    {expanded?children():null}
  </details>;
}
