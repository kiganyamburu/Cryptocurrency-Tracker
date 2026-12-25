import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signupSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(60, "Name must be 60 characters or fewer."),
    email: z.string().trim().email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const transactionInputSchema = z.object({
  coinId: z
    .string()
    .trim()
    .min(1, "Please select a coin.")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Invalid coin identifier."),
  coinSymbol: z.string().trim().min(1).max(20),
  coinName: z.string().trim().min(1).max(100),
  coinImage: z.string().trim().url().or(z.literal("")).default(""),
  type: z.enum(["buy", "sell"]),
  quantity: z
    .number({ message: "Quantity must be a valid number." })
    .positive("Quantity must be greater than 0.")
    .finite("Quantity must be a finite number."),
  priceUsd: z
    .number({ message: "Price must be a valid number." })
    .positive("Price must be greater than 0.")
    .finite("Price must be a finite number."),
  date: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), "Please enter a valid date.")
    .refine(
      (val) => Date.parse(val) <= Date.now() + 24 * 60 * 60 * 1000,
      "Transaction date cannot be in the future."
    ),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer.").optional(),
});

export const watchlistInputSchema = z.object({
  coinId: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Invalid coin identifier."),
  coinSymbol: z.string().trim().min(1).max(20),
  coinName: z.string().trim().min(1).max(100),
  coinImage: z.string().trim().url().or(z.literal("")).default(""),
});

export const alertInputSchema = z.object({
  coinId: z
    .string()
    .trim()
    .min(1, "Please select a coin.")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Invalid coin identifier."),
  coinSymbol: z.string().trim().min(1).max(20),
  coinName: z.string().trim().min(1).max(100),
  coinImage: z.string().trim().url().or(z.literal("")).default(""),
  condition: z.enum(["above", "below"]),
  targetPrice: z
    .number({ message: "Target price must be a valid number." })
    .positive("Target price must be greater than 0.")
    .finite("Target price must be a finite number."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type TransactionInput = z.infer<typeof transactionInputSchema>;
export type WatchlistInput = z.infer<typeof watchlistInputSchema>;
export type AlertInput = z.infer<typeof alertInputSchema>;
