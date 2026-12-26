import {recurrenceSchema} from '../recurrence';
import { z } from 'zod';
export const taskStatus=z.enum(['TODO','IN_PROGRESS','DONE']);
const fields={title:z.string().trim().min(1).max(120),description:z.string().trim().max(2000),priority:z.enum(['LOW','MEDIUM','HIGH']),dueAt:z.string().datetime({offset:true}).nullable(),assigneeId:z.string().uuid().nullable()};
export const createTaskSchema=z.object({...fields,description:fields.description.default(''),priority:fields.priority.default('MEDIUM'),dueAt:fields.dueAt.default(null),assigneeId:fields.assigneeId.default(null),groupId:z.string().uuid().nullable().default(null),recurrence:recurrenceSchema.optional()}).strict();
export const updateTaskSchema=z.object(fields).partial().strict().refine(v=>Object.keys(v).length>0);
export const statusSchema=z.object({status:taskStatus}).strict();
export type CreateTaskDto=z.infer<typeof createTaskSchema>;
export type UpdateTaskDto=z.infer<typeof updateTaskSchema>;

export const subtaskCreateSchema=z.object({title:z.string().trim().min(1).max(120)}).strict();
export const subtaskUpdateSchema=z.object({title:z.string().trim().min(1).max(120).optional(),done:z.boolean().optional()}).strict().refine(v=>Object.keys(v).length>0);
