import { z } from 'zod';
export const profileSchema=z.object({username:z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/),bio:z.string().trim().max(160)}).strict();
export const thoughtSchema=z.object({body:z.string().trim().min(1).refine(v=>Array.from(v).length<=250),audience:z.enum(['PRIVATE','FOLLOWERS','GROUP']).default('PRIVATE'),groupId:z.string().uuid().nullable().default(null)}).strict().refine(v=>(v.audience==='GROUP')===!!v.groupId);
export const feedSchema=z.object({scope:z.enum(['ALL','MINE','FOLLOWING','GROUPS']).default('ALL'),cursor:z.string().uuid().optional()}).strict();
export const searchSchema=z.object({q:z.string().trim().min(2).max(24).regex(/^[a-zA-Z0-9_]+$/)}).strict();
export type ProfileDto=z.infer<typeof profileSchema>;
export type ThoughtDto=z.infer<typeof thoughtSchema>;
export type FeedDto=z.infer<typeof feedSchema>;
