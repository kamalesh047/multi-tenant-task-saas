import { z } from 'zod';

export const registerSchema = z.object({
    body: z.object({
        name: z.string().trim().min(1, 'Name cannot be empty'),
        email: z.string().email('Invalid email format'),
        password: z.string().min(8, 'Password must be at least 8 characters long'),
        organization_name: z.string().trim().min(1, 'Organization name cannot be empty')
    })
});

export const registerUserSchema = z.object({
    body: z.object({
        email: z.string().email('Invalid email format'),
        password: z.string().min(8, 'Password must be at least 8 characters long'),
        role: z.enum(['admin', 'member'], { errorMap: () => ({ message: 'Role must be either admin or member' }) })
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: z.string().email('Invalid email format'),
        password: z.string().min(1, 'Password is required')
    })
});

export const createTaskSchema = z.object({
    body: z.object({
        title: z.string().trim().min(1, 'Title cannot be empty'),
        description: z.string().trim().min(1, 'Description cannot be empty').optional()
    })
});

export const updateTaskSchema = z.object({
    body: z.object({
        title: z.string().trim().min(1, 'Title cannot be empty').optional(),
        description: z.string().trim().min(1, 'Description cannot be empty').optional(),
        status: z.enum(['pending', 'in_progress', 'completed'], { errorMap: () => ({ message: 'Status is invalid' }) }).optional()
    })
});

export const refreshTokenSchema = z.object({
    body: z.object({
        refreshToken: z.string().min(1, 'Refresh token is required')
    })
});
