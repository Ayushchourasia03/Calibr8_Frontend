import { z } from 'zod';

const email = z.string().trim().min(1, 'Enter your email').email('Enter a full email address, like name@college.edu').max(254, 'That email is too long');
const bytes = (s) => new TextEncoder().encode(s).length;

const password = z
  .string()
  .min(8, 'At least 8 characters')
  .refine((p) => bytes(p) <= 72, 'Too long (at most 72 bytes)')
  .refine((p) => !/^(.)\1+$/.test(p), 'Choose a less predictable password');

export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

/** Mirrors the backend rules (APIdetails §3.5) so most mistakes are caught before sending. */
export const signupSchema = z
  .object({
    name: z.string().trim().max(60, 'At most 60 characters'),
    email,
    password,
    terms: z.literal(true, { message: 'Please accept the terms to continue' }),
  })
  .refine((v) => v.password.trim().toLowerCase() !== v.email.trim().toLowerCase(), { path: ['password'], message: 'Password must differ from your email' })
  .refine((v) => !v.name || v.password.trim().toLowerCase() !== v.name.trim().toLowerCase(), { path: ['password'], message: 'Password must differ from your name' });
