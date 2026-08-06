import { z } from 'zod';

export const presentationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  region: z.string().min(1),
  slides: z.array(z.string().min(1)).min(1),
  source: z.string().optional(),
});

export const locationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  region: z.string().min(1),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  presentationId: z.string().min(1),
  visible: z.boolean(),
  category: z.string().optional(),
  description: z.string().optional(),
});

export const regionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  map: z.string().min(1),
  featuredPresentationId: z.string().optional(),
  featuredLabel: z.string().optional(),
});

export const presentationsSchema = z.array(presentationSchema);
export const locationsSchema = z.array(locationSchema);
export const regionsSchema = z.array(regionSchema).min(1);
export type Presentation = z.infer<typeof presentationSchema>;
export type Location = z.infer<typeof locationSchema>;
export type Region = z.infer<typeof regionSchema>;
