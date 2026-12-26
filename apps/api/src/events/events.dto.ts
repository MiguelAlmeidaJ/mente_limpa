import {recurrenceSchema} from '../recurrence';
import { z } from 'zod';
const date=z.string().datetime({offset:true});
const fields={title:z.string().trim().min(1).max(120),description:z.string().trim().max(2000).default(''),location:z.string().trim().max(200).default(''),startsAt:date,endsAt:date,allDay:z.boolean().default(false)};
export const eventSchema=z.object({...fields,groupId:z.string().uuid().nullable().default(null),recurrence:recurrenceSchema.optional()}).strict().refine(v=>Date.parse(v.endsAt)>Date.parse(v.startsAt),{message:'Fim deve ser posterior ao início'});
export const editEventSchema=z.object(fields).strict().refine(v=>Date.parse(v.endsAt)>Date.parse(v.startsAt),{message:'Fim deve ser posterior ao início'});
export const rangeSchema=z.object({from:date,to:date}).strict().refine(v=>Date.parse(v.to)>Date.parse(v.from)&&Date.parse(v.to)-Date.parse(v.from)<=93*86400000);
export type EventDto=z.infer<typeof eventSchema>;
export type EditEventDto=z.infer<typeof editEventSchema>;
