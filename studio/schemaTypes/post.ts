import { defineField, defineType } from 'sanity';
import { descriptionField, placeholderField, slugField } from './fields';

export const post = defineType({
  name: 'post',
  title: 'Blog post',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    slugField('/blog'),
    descriptionField,
    defineField({
      name: 'author',
      type: 'reference',
      to: [{ type: 'author' }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'coverImage',
      type: 'image',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })],
    }),
    defineField({
      name: 'topic',
      type: 'string',
      description: 'Which chip on the blog page this post sits under.',
      options: {
        list: [
          { title: 'Cost', value: 'cost' },
          { title: 'AI search', value: 'ai-search' },
          { title: 'Platforms', value: 'platforms' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'shortAnswer',
      title: 'Short answer',
      type: 'text',
      rows: 3,
      description: 'One or two sentences shown at the top of the post and on the blog page. Answer the title’s question directly.',
      validation: (rule) => rule.max(280),
    }),
    defineField({ name: 'pubDate', title: 'Published', type: 'date', validation: (rule) => rule.required() }),
    defineField({ name: 'updatedDate', title: 'Updated', type: 'date' }),
    defineField({ name: 'body', type: 'blockContent' }),
    placeholderField,
  ],
  orderings: [{ title: 'Newest first', name: 'pubDateDesc', by: [{ field: 'pubDate', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', author: 'author.name', date: 'pubDate', media: 'coverImage' },
    prepare: ({ title, author, date, media }) => ({ title, subtitle: [author, date].filter(Boolean).join(' · '), media }),
  },
});
