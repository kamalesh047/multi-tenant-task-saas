import { z } from 'zod';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, "Title must be at least 3 characters long"),
    description: z.string().optional()
  })
});

export const updateTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3, "Title must be at least 3 characters long").optional(),
    description: z.string().optional(),
    status: z.enum(["todo", "in-progress", "done"], {
      errorMap: () => ({ message: "Status must be: todo, in-progress, or done" })
    }).optional()
  })
});

export const getTasksQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    status: z.enum(["todo", "in-progress", "done"]).optional(),
    sortBy: z.enum(["created_at", "title"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
    cursor: z.string().optional()
  }).optional()
});
