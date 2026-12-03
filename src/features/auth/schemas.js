import { z } from 'zod';

export const emailSchema = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().email('Enter a full email address, like name@college.edu'),
  terms: z.literal(true, { message: 'Please accept the terms to continue' }).optional(),
});

export const signupSchema = emailSchema.extend({
  name: z.string().trim().min(2, 'Tell us your name'),
  terms: z.literal(true, { message: 'Please accept the terms to continue' }),
});

export const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });
