import { z } from 'zod';
import { BadRequestException } from '@nestjs/common';
export const recurrenceSchema=z.object({frequency:z.enum(['DAILY','WEEKLY','MONTHLY','YEARLY']),count:z.number().int().min(2).max(30)}).strict();
export type Recurrence=z.infer<typeof recurrenceSchema>;
export function occurrence(base:Date,rule:Recurrence,index:number){
 const d=new Date(base);
 if(rule.frequency==='DAILY'||rule.frequency==='WEEKLY')d.setUTCDate(d.getUTCDate()+index*(rule.frequency==='WEEKLY'?7:1));
 else{
 const original=base.getUTCDate();d.setUTCDate(1);
 d.setUTCMonth(base.getUTCMonth()+index*(rule.frequency==='YEARLY'?12:1));
 const last=new Date(d);last.setUTCMonth(last.getUTCMonth()+1);last.setUTCDate(0);
 d.setUTCDate(Math.min(original,last.getUTCDate()));
 }
 if(!Number.isFinite(d.getTime())||d.getUTCFullYear()>9999)throw new BadRequestException('Data de recorrência inválida');
 return d;
}
