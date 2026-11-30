import { z } from "zod";

export const enquirySchema = z.object({
  type: z.enum(["contact", "provider_request", "assessment_request"]),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(160).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  country: z.string().trim().max(100).optional().default(""),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(10).max(5000),
  product: z.string().trim().max(200).optional().default(""),
  quantity: z.string().trim().max(100).optional().default(""),
  corridor: z.string().trim().max(100).optional().default(""),
  consent: z.boolean().optional().default(false),
  website: z.string().trim().max(200).optional().default(""),
});
