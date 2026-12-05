import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
  }),
});

const highlights = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/highlights' }),
  schema: z.object({
    title: z.string(),
    // The home page card's caption, such as "Swisscom challenge" or "Inventory app". May use the live count placeholders ({total}, ...).
    kind: z.string(),
    // A shorter title for the home page card, which has room for one line.
    cardTitle: z.string().optional(),
    track: z.enum(['compete', 'build', 'research']),
    when: z.string(),
    // A headline fact for the chat's site text. Not shown on the pages.
    stat: z.string(),
    summary: z.string(),
    order: z.number(),
    date: z.coerce.date().optional(),
    youtube: z.string().optional(),
    marketplace: z.string().optional(),
    installsFallback: z.number().optional(),
    openVsx: z.string().optional(),
    downloadsFallback: z.number().optional(),
    thumbnail: z.string().optional(),
    // A small 16:9 image for the card on the home page. Falls back to the thumbnail.
    cardImage: z.string().optional(),
    thumbnailPosition: z.string().default('center'),
    // For a tall image: it sits at the right of the detail page, with the text around it.
    thumbnailFloat: z.boolean().default(false),
    gallery: z
      .array(z.object({ src: z.string(), alt: z.string(), full: z.string().optional(), position: z.string().optional() }))
      .default([]),
    galleryVideo: z.string().optional(),
    // Alt text and enlarged photo for the lead image when the page shows a single thumbnail.
    thumbnailAlt: z.string().optional(),
    thumbnailFull: z.string().optional(),
    // A grid of photos that sits with the last paragraph of the text, after the links.
    photoGrid: z
      .array(z.object({ src: z.string(), alt: z.string(), full: z.string().optional(), position: z.string().optional() }))
      .default([]),
    links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  }),
});

export const collections = { blog, highlights };
