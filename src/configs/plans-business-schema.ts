import { z } from 'zod'
import {
  type PlanTypeProps,
  plansBusinessConfig,
} from '@/configs/plans-business'

export const BUSINESS_PLAN_KEYS: readonly PlanTypeProps[] = [
  'free',
  'basic',
  'pro',
  'master',
] as const

const limitSchema = z.number().int().min(-1).max(100000)

const socialMediasSchema = z.object({
  linkedin: z.boolean(),
  kwai: z.boolean(),
  tiktok: z.boolean(),
  threads: z.boolean(),
  site: z.boolean(),
  facebook: z.boolean(),
  instagram: z.boolean(),
  twitter: z.boolean(),
  youtube: z.boolean(),
  whatsapp: z.boolean(),
  telegram: z.boolean(),
  pinterest: z.boolean(),
  snapchat: z.boolean(),
  reddit: z.boolean(),
  behance: z.boolean(),
  twitch: z.boolean(),
  tumblr: z.boolean(),
  discord: z.boolean(),
  email: z.boolean(),
})

export const businessPlanDefinitionSchema = z.object({
  title: z.string().trim().min(2).max(40),
  description: z.string().trim().min(4).max(160),
  tag: z.string().trim().max(30).optional(),
  popular: z.boolean(),
  price: z.number().int().min(0).max(10000000),
  frequency: z.string().trim().min(1).max(20),
  durationMonths: z.number().int().min(0).max(36),
  premiumFeatures: z.object({
    prioritySearch: z.boolean(),
    verifiedBadge: z.boolean(),
    hideCompetitors: z.boolean(),
    stickyCta: z.boolean(),
    analytics: z.boolean(),
  }),
  imageGallery: z.object({
    enabled: z.boolean(),
    limit: z.number().int().min(0).max(500),
  }),
  socialMedias: socialMediasSchema,
  businessPhones: z.object({
    quantity: limitSchema,
  }),
  addresses: z.object({
    quantity: limitSchema,
  }),
  mapHighlights: z.object({
    limit: limitSchema,
  }),
  propertyHighlights: z.object({
    limit: limitSchema,
  }),
  serviceListings: z.object({
    quantity: limitSchema,
  }),
})

export const businessPlansConfigSchema = z.object({
  free: businessPlanDefinitionSchema.refine(p => p.price === 0, {
    message: 'Free business plan must have price 0',
  }),
  basic: businessPlanDefinitionSchema.refine(p => p.price > 0, {
    message: 'Basic business plan must have positive price',
  }),
  pro: businessPlanDefinitionSchema.refine(p => p.price > 0, {
    message: 'Pro business plan must have positive price',
  }),
  master: businessPlanDefinitionSchema.refine(p => p.price > 0, {
    message: 'Master business plan must have positive price',
  }),
})

export type BusinessPlanDefinition = z.infer<
  typeof businessPlanDefinitionSchema
>
export type BusinessPlansMap = z.infer<typeof businessPlansConfigSchema>

export function getDefaultBusinessPlansMap(): BusinessPlansMap {
  return {
    free: {
      ...plansBusinessConfig.free,
      premiumFeatures: { ...plansBusinessConfig.free.premiumFeatures },
      imageGallery: { ...plansBusinessConfig.free.imageGallery },
      socialMedias: { ...plansBusinessConfig.free.socialMedias },
      businessPhones: { ...plansBusinessConfig.free.businessPhones },
      addresses: { ...plansBusinessConfig.free.addresses },
      mapHighlights: { ...plansBusinessConfig.free.mapHighlights },
      propertyHighlights: { ...plansBusinessConfig.free.propertyHighlights },
      serviceListings: { ...plansBusinessConfig.free.serviceListings },
    },
    basic: {
      ...plansBusinessConfig.basic,
      premiumFeatures: { ...plansBusinessConfig.basic.premiumFeatures },
      imageGallery: { ...plansBusinessConfig.basic.imageGallery },
      socialMedias: { ...plansBusinessConfig.basic.socialMedias },
      businessPhones: { ...plansBusinessConfig.basic.businessPhones },
      addresses: { ...plansBusinessConfig.basic.addresses },
      mapHighlights: { ...plansBusinessConfig.basic.mapHighlights },
      propertyHighlights: { ...plansBusinessConfig.basic.propertyHighlights },
      serviceListings: { ...plansBusinessConfig.basic.serviceListings },
    },
    pro: {
      ...plansBusinessConfig.pro,
      premiumFeatures: { ...plansBusinessConfig.pro.premiumFeatures },
      imageGallery: { ...plansBusinessConfig.pro.imageGallery },
      socialMedias: { ...plansBusinessConfig.pro.socialMedias },
      businessPhones: { ...plansBusinessConfig.pro.businessPhones },
      addresses: { ...plansBusinessConfig.pro.addresses },
      mapHighlights: { ...plansBusinessConfig.pro.mapHighlights },
      propertyHighlights: { ...plansBusinessConfig.pro.propertyHighlights },
      serviceListings: { ...plansBusinessConfig.pro.serviceListings },
    },
    master: {
      ...plansBusinessConfig.master,
      premiumFeatures: { ...plansBusinessConfig.master.premiumFeatures },
      imageGallery: { ...plansBusinessConfig.master.imageGallery },
      socialMedias: { ...plansBusinessConfig.master.socialMedias },
      businessPhones: { ...plansBusinessConfig.master.businessPhones },
      addresses: { ...plansBusinessConfig.master.addresses },
      mapHighlights: { ...plansBusinessConfig.master.mapHighlights },
      propertyHighlights: { ...plansBusinessConfig.master.propertyHighlights },
      serviceListings: { ...plansBusinessConfig.master.serviceListings },
    },
  }
}
