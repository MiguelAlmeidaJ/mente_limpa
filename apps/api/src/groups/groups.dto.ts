import { z } from 'zod';
export const groupSchema=z.object({name:z.string().trim().min(2).max(80),description:z.string().trim().max(300).default(''),kind:z.enum(['HOME','WORK','FRIENDS','OTHER']).default('OTHER')}).strict();
export type GroupDto=z.infer<typeof groupSchema>;
