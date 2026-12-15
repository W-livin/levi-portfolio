import { z } from 'zod';
import { categories } from './sections.ts';

const text = z.string().trim().min(1);
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const knowledgeCategories = categories.map(({ slug }) => slug);

const order = z.number().int().default(100);
const status = z.enum(['draft', 'published']);
const keywords = z.array(text).default([]);
const localFile = text;
const link = z.strictObject({ label: text, url: text, kind: text });
const links = z.array(link).optional();
const projectLinks = z.array(link.extend({ placement: z.literal('overview').optional() })).optional();

const archiveSections = z.array(z.strictObject({
  slug,
  title: text,
  order: z.number().int().optional(),
})).refine((items) => new Set(items.map((item) => item.slug)).size === items.length, {
  message: '栏目 slug 必须唯一',
}).default([]);

const publicEntry = {
  title: text,
  englishTitle: text.optional(),
  slug,
  tags: keywords,
  order,
  status,
};

const archiveFields = {
  ...publicEntry,
  description: text,
  cover: localFile.optional(),
  coverAlt: text.optional(),
  genre: text,
  disciplines: z.array(text),
  overview: text.optional(),
  sections: archiveSections,
  links,
};

export const projectSchema = z.strictObject({
  ...archiveFields,
  links: projectLinks,
  tools: z.array(text).optional(),
  roles: z.array(text),
  projectStatus: z.enum(['concept', 'prototype', 'in-development', 'completed']),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
}).refine(({ cover, coverAlt }) => !cover || !!coverAlt, {
  path: ['coverAlt'],
  message: '有封面时须提供替代文字',
});

export const gameSchema = z.strictObject({
  ...archiveFields,
  developer: text.optional(),
}).refine(({ cover, coverAlt }) => !cover || !!coverAlt, {
  path: ['coverAlt'],
  message: '有封面时须提供替代文字',
});

export const documentSchema = z.strictObject({
  ...publicEntry,
  description: text,
  owner: slug,
  type: slug,
  chapterGroup: text.optional(),
  previousAnchor: text.optional(),
  category: slug.optional(),
  createdAt: z.iso.date().optional(),
  updatedAt: z.iso.date().optional(),
});

export const knowledgeSchema = z.strictObject({
  ...publicEntry,
  description: text.optional(),
  category: z.enum(knowledgeCategories),
  createdAt: z.iso.date().optional(),
  updatedAt: z.iso.date().optional(),
});

const education = z.strictObject({
  school: text,
  major: text.optional(),
  degree: text.optional(),
  period: text.optional(),
});

export const profileSchema = z.strictObject({
  displayName: text.optional(),
  title: text.optional(),
  description: text.optional(),
  englishTitle: text.optional(),
  careerDirection: text.optional(),
  education: z.array(education).optional(),
  skills: z.array(text).optional(),
  projectLinks: links,
  contacts: links,
  avatar: localFile.optional(),
  avatarAlt: text.optional(),
  resume: localFile.optional(),
  tags: keywords,
  status: status.default('published'),
}).refine(({ avatar, avatarAlt }) => !avatar || !!avatarAlt, {
  path: ['avatarAlt'],
  message: '有头像时须提供替代文字',
});

export const experienceSchema = z.array(z.strictObject({
  title: text,
  genre: text,
  playtime: z.union([z.number().nonnegative(), text]).optional(),
  experience: text,
  researchLink: text.optional(),
  order,
}));

export const documentTypeOrder = {
  Projects: ['design-document', 'combat-design', 'system-design', 'implementation', 'devlog', 'retrospective'],
  Research: ['overview', 'combat-analysis', 'system-analysis', 'topic', 'mechanic-analysis', 'research-summary'],
} as const;

export type Archive = z.infer<typeof projectSchema> | z.infer<typeof gameSchema>;
export type Document = z.infer<typeof documentSchema>;
export type Knowledge = z.infer<typeof knowledgeSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type GamingExperience = z.infer<typeof experienceSchema>[number];
