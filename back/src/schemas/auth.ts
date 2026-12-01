import { z } from "zod";

export const registerBodySchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{10,15}$/, "Некорректный телефон"),
  password: z
    .string()
    .min(8)
    .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
      message: "Пароль должен содержать буквы и цифры",
    }),
  verificationChannel: z.enum(["email", "phone"]),
});

export const verifyBodySchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  code: z.string().trim().regex(/^\d{6}$/, "Код из 6 цифр"),
});

export const loginBodySchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const profileBodySchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{10,15}$/, "Некорректный телефон"),
});

export const passwordBodySchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
      message: "Пароль должен содержать буквы и цифры",
    }),
});

export const refreshBodySchema = z.object({
  refreshToken: z.string().min(20),
});

export const logoutBodySchema = z.object({
  refreshToken: z.string().min(20).optional(),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type VerifyBody = z.infer<typeof verifyBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type ProfileBody = z.infer<typeof profileBodySchema>;
export type PasswordBody = z.infer<typeof passwordBodySchema>;
export type RefreshBody = z.infer<typeof refreshBodySchema>;
export type LogoutBody = z.infer<typeof logoutBodySchema>;
