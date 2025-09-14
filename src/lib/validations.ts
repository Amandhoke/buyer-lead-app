import { z } from 'zod'

// Enum schemas
export const citySchema = z.enum(['CHANDIGARH', 'MOHALI', 'ZIRAKPUR', 'PANCHKULA', 'OTHER'])
export const propertyTypeSchema = z.enum(['APARTMENT', 'VILLA', 'PLOT', 'OFFICE', 'RETAIL'])
export const bhkSchema = z.enum(['ONE', 'TWO', 'THREE', 'FOUR', 'STUDIO']).optional()
export const purposeSchema = z.enum(['BUY', 'RENT'])
export const timelineSchema = z.enum(['ZERO_TO_THREE_MONTHS', 'THREE_TO_SIX_MONTHS', 'MORE_THAN_SIX_MONTHS', 'EXPLORING'])
export const sourceSchema = z.enum(['WEBSITE', 'REFERRAL', 'WALK_IN', 'CALL', 'OTHER'])
export const statusSchema = z.enum(['NEW', 'QUALIFIED', 'CONTACTED', 'VISITED', 'NEGOTIATION', 'CONVERTED', 'DROPPED'])

// Base buyer schema
export const buyerBaseSchema = z.object({
  fullName: z.string()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must be at most 80 characters'),
  
  email: z.string()
    .email('Invalid email format')
    .optional()
    .or(z.literal('')),
  
  phone: z.string()
    .regex(/^\d{10,15}$/, 'Phone must be 10-15 digits'),
  
  city: citySchema,
  propertyType: propertyTypeSchema,
  bhk: bhkSchema,
  purpose: purposeSchema,
  
  budgetMin: z.number()
    .int()
    .positive('Budget minimum must be positive')
    .optional(),
  
  budgetMax: z.number()
    .int()
    .positive('Budget maximum must be positive')
    .optional(),
  
  timeline: timelineSchema,
  source: sourceSchema,
  status: statusSchema.default('NEW'),
  
  notes: z.string()
    .max(1000, 'Notes must be at most 1000 characters')
    .optional()
    .or(z.literal('')),
  
  tags: z.array(z.string()).default([]),
})

// ✅ Refined buyer schema
export const buyerSchema = buyerBaseSchema
  .refine((data) => {
    if (['APARTMENT', 'VILLA'].includes(data.propertyType) && !data.bhk) {
      return false
    }
    return true
  }, {
    message: 'BHK is required for Apartment and Villa property types',
    path: ['bhk']
  })
  .refine((data) => {
    if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
      return false
    }
    return true
  }, {
    message: 'Budget maximum must be greater than or equal to budget minimum',
    path: ['budgetMax']
  })

// ✅ Create buyer schema (omit status)
export const createBuyerSchema = buyerBaseSchema.omit({ status: true })

// ✅ Update buyer schema (partial + extend)
export const updateBuyerSchema = buyerBaseSchema.partial().extend({
  id: z.string(),
  updatedAt: z.date().optional()
})

// ✅ CSV import schema
export const csvBuyerSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().regex(/^\d{10,15}$/),
  city: z.string().refine((val) => ['Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other'].includes(val)),
  propertyType: z.string().refine((val) => ['Apartment', 'Villa', 'Plot', 'Office', 'Retail'].includes(val)),
  bhk: z.string().optional(),
  purpose: z.string().refine((val) => ['Buy', 'Rent'].includes(val)),
  budgetMin: z.string().optional(),
  budgetMax: z.string().optional(),
  timeline: z.string().refine((val) => ['0-3m', '3-6m', '>6m', 'Exploring'].includes(val)),
  source: z.string().refine((val) => ['Website', 'Referral', 'Walk-in', 'Call', 'Other'].includes(val)),
  notes: z.string().optional(),
  tags: z.string().optional(),
  status: z.string().refine((val) => ['New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped'].includes(val)).default('New'),
})

// ✅ Search/Filter schemas
export const buyerFilterSchema = z.object({
  search: z.string().optional(),
  city: citySchema.optional(),
  propertyType: propertyTypeSchema.optional(),
  status: statusSchema.optional(),
  timeline: timelineSchema.optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(50).default(10),
  sortBy: z.enum(['fullName', 'phone', 'city', 'propertyType', 'timeline', 'status', 'updatedAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// ✅ CSV enum mapping
export const mapCsvEnums = {
  city: {
    'Chandigarh': 'CHANDIGARH',
    'Mohali': 'MOHALI',
    'Zirakpur': 'ZIRAKPUR',
    'Panchkula': 'PANCHKULA',
    'Other': 'OTHER',
  } as const,
  
  propertyType: {
    'Apartment': 'APARTMENT',
    'Villa': 'VILLA',
    'Plot': 'PLOT',
    'Office': 'OFFICE',
    'Retail': 'RETAIL',
  } as const,
  
  bhk: {
    '1': 'ONE',
    '2': 'TWO',
    '3': 'THREE',
    '4': 'FOUR',
    'Studio': 'STUDIO',
  } as const,
  
  purpose: {
    'Buy': 'BUY',
    'Rent': 'RENT',
  } as const,
  
  timeline: {
    '0-3m': 'ZERO_TO_THREE_MONTHS',
    '3-6m': 'THREE_TO_SIX_MONTHS',
    '>6m': 'MORE_THAN_SIX_MONTHS',
    'Exploring': 'EXPLORING',
  } as const,
  
  source: {
    'Website': 'WEBSITE',
    'Referral': 'REFERRAL',
    'Walk-in': 'WALK_IN',
    'Call': 'CALL',
    'Other': 'OTHER',
  } as const,
  
  status: {
    'New': 'NEW',
    'Qualified': 'QUALIFIED',
    'Contacted': 'CONTACTED',
    'Visited': 'VISITED',
    'Negotiation': 'NEGOTIATION',
    'Converted': 'CONVERTED',
    'Dropped': 'DROPPED',
  } as const,
}

// ✅ Types
export type Buyer = z.infer<typeof buyerSchema>
export type CreateBuyer = z.infer<typeof createBuyerSchema>
export type UpdateBuyer = z.infer<typeof updateBuyerSchema>
export type CsvBuyer = z.infer<typeof csvBuyerSchema>
export type BuyerFilter = z.infer<typeof buyerFilterSchema>
