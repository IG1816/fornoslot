import { z } from "zod";

export const authSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(72),
});

export const bakeryOnboardingSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "invalid_slug")
    .min(2)
    .max(60),
  timezone: z.string().min(3).max(64).default("America/Sao_Paulo"),
  locale_default: z.enum(["pt", "en"]).default("pt"),
});

export const availabilityRuleSchema = z
  .object({
    weekday: z.coerce.number().int().min(0).max(6),
    start_time: z.string().regex(/^\d{2}:\d{2}$/),
    end_time: z.string().regex(/^\d{2}:\d{2}$/),
    slot_minutes: z.coerce.number().refine((v) => [15, 30, 45, 60].includes(v)),
    capacity: z.coerce.number().int().min(1).max(50),
  })
  .refine((v) => v.start_time < v.end_time, { message: "time_order" });

export const bookingFormSchema = z.object({
  bakerySlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(8).max(30),
  customerEmail: z.union([
    z.literal(""),
    z.string().trim().email().max(200),
  ]),
  locale: z.enum(["pt", "en"]),
  slotStart: z.string().refine((s) => !Number.isNaN(Date.parse(s))),
  slotEnd: z.string().refine((s) => !Number.isNaN(Date.parse(s))),
  notes: z.string().max(1000).default(""),
  website: z.string().max(0).optional(), // honeypot
});

export const bookingStatusSchema = z.object({
  bookingId: z.string().uuid(),
  status: z.enum(["confirmed", "cancelled", "completed", "pending"]),
});
