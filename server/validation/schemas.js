import { z } from 'zod';

const trimmed = (max = 200) => z.string().trim().min(1).max(max);
const optionalText = (max = 200) => z.string().trim().max(max).optional().default('');

export const emailSchema = z.string().trim().toLowerCase().email().max(254);

export const passwordSchema = z.string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerSchema = z.object({
  name: trimmed(100),
  email: emailSchema,
  password: passwordSchema,
  phone: optionalText(30),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z.object({
  token: z.string().min(32).max(128),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const profileSchema = z.object({
  name: trimmed(100),
  phone: optionalText(30),
});

export const propertySchema = z.object({
  title: trimmed(160),
  subtitle: optionalText(200),
  description: z.string().trim().min(20).max(6000),
  price: z.number().int().min(0).max(1_000_000_000),
  listingType: z.enum(['sale', 'rent']),
  propertyType: z.enum(['villa', 'apartment', 'penthouse', 'townhouse', 'estate']),
  status: z.enum(['draft', 'published', 'unpublished']).optional().default('draft'),
  bedrooms: z.number().int().min(0).max(50),
  bathrooms: z.number().int().min(0).max(50),
  areaSqm: z.number().int().min(0).max(100000),
  yearBuilt: z.number().int().min(1600).max(2100).nullable().optional(),
  city: trimmed(100),
  neighborhood: optionalText(100),
  address: optionalText(250),
  country: optionalText(80).default('Portugal'),
  images: z.array(z.string().trim().max(500)).min(1).max(12),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  featured: z.boolean().optional().default(false),
});

export const propertyPatchSchema = propertySchema.partial();

export const propertyQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  type: z.enum(['all', 'villa', 'apartment', 'penthouse', 'townhouse', 'estate']).optional().default('all'),
  listing: z.enum(['all', 'sale', 'rent']).optional().default('all'),
  city: z.string().trim().max(100).optional().default('all'),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
  bathrooms: z.coerce.number().int().min(0).max(20).optional(),
  amenity: z.string().trim().max(60).optional().default(''),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'popular', 'area-desc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(12),
});

export const inquirySchema = z.object({
  propertyId: z.number().int().positive(),
  name: trimmed(100),
  email: emailSchema,
  phone: optionalText(30),
  message: z.string().trim().min(10).max(2000),
});

export const inquiryStatusSchema = z.object({
  status: z.enum(['new', 'contacted', 'closed']),
});

export const adminUserCreateSchema = z.object({
  name: trimmed(100),
  email: emailSchema,
  password: passwordSchema,
  roleId: z.number().int().positive(),
  phone: optionalText(30),
  isActive: z.boolean().optional().default(true),
});

export const adminUserPatchSchema = z.object({
  name: trimmed(100).optional(),
  phone: optionalText(30).optional(),
  roleId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

export const rolePermissionsSchema = z.object({
  permissionIds: z.array(z.number().int().positive()).max(60),
});
