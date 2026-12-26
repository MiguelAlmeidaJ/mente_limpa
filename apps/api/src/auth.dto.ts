import { z } from 'zod';
const credentials = z.object({email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),password:z.string().min(12).max(128)}).strict();
export const loginSchema=credentials.extend({code:z.string().trim().max(40).optional()});
export const registerSchema = credentials.extend({name:z.string().trim().min(2).max(100)});
export type LoginDto = z.infer<typeof loginSchema>;
export type RegisterDto = z.infer<typeof registerSchema>;
