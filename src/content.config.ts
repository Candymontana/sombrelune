import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const base = {
  titre: z.string(),
  date: z.coerce.date(),
  langue: z.enum(['fr', 'en', 'autre']).default('fr'),
  brouillon: z.boolean().default(false),
};
const texte = z.string().nullish().transform((v) => v ?? '');
const files = (dir: string, ext: string) => glob({ pattern: `**/*.${ext}`, base: `./src/content/${dir}` });

export const collections = {
  chansons: defineCollection({
    loader: files('chansons', 'yml'),
    schema: z.object({
      ...base,
      liens: z.array(z.object({ nom: z.string(), url: z.string().regex(/^https?:\/\//, 'Un lien doit commencer par https://') })).nullish().transform((v) => v ?? []),
      note: texte,
      paroles: texte,
    }),
  }),
  poemes: defineCollection({ loader: files('poemes', 'yml'), schema: z.object({ ...base, texte }) }),
  photos: defineCollection({
    loader: files('photos', 'yml'),
    schema: ({ image }: SchemaContext) =>
      z.object({
        ...base,
        note: texte,
        images: z.array(z.object({ image: image(), description: texte })).min(1),
      }),
  }),
  journal: defineCollection({ loader: files('journal', 'md'), schema: z.object({ ...base }) }),
};
