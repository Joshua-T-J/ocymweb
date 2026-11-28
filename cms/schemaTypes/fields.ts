import { defineArrayMember, defineField } from 'sanity';

/** Same rules as the zod contract the website validates at build time (src/app/core/content). */
const HTTPS = /^https:\/\//;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** These words are part of the website's own page addresses (/news/page/2), so they cannot be slugs. */
const RESERVED_SLUGS: ReadonlySet<string> = new Set(['page', 'category', 'language']);

export const httpsUrl = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'url',
    validation: (rule) => rule.required().uri({ scheme: ['https'] }),
  });

/** Image with mandatory alt text (accessibility) and an uploaded asset (the site needs its size). */
export const imageWithAlt = (name: string, title: string, required = true) =>
  defineField({
    name,
    title,
    type: 'image',
    options: { hotspot: true },
    fields: [
      defineField({
        name: 'alt',
        title: 'Alt text',
        description: 'Describe the picture for people who cannot see it.',
        type: 'string',
        validation: (rule) => rule.required().max(160),
      }),
    ],
    validation: required ? (rule) => rule.required() : undefined,
  });

/** A photo in a list: needs a description for blind visitors, may have a caption. */
export const galleryPhoto = () =>
  defineArrayMember({
    type: 'image',
    options: { hotspot: true },
    fields: [
      defineField({
        name: 'alt',
        title: 'Describe the photo',
        description: 'One short sentence, e.g. "Youth members planting saplings".',
        type: 'string',
        validation: (rule) => rule.required().max(160),
      }),
      defineField({ name: 'caption', title: 'Caption (optional)', type: 'string' }),
    ],
  });

export const orderField = defineField({
  name: 'order',
  title: 'Order',
  description: 'Lower numbers appear first.',
  type: 'number',
  initialValue: 10,
  validation: (rule) => rule.required().integer(),
});

export const slugField = defineField({
  name: 'slug',
  title: 'Slug (web address)',
  type: 'slug',
  options: { source: 'title', maxLength: 80 },
  validation: (rule) =>
    rule.required().custom((value) => {
      const current = value?.current;
      if (!current || !SLUG.test(current)) {
        return 'Use lowercase letters, numbers and dashes only.';
      }
      return RESERVED_SLUGS.has(current) ? `"${current}" is reserved. Pick another word.` : true;
    }),
});

/** Restricted rich text: only what the website can render. Links must be https, mailto or tel. */
export const richText = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'block',
        styles: [
          { title: 'Paragraph', value: 'normal' },
          { title: 'Malayalam paragraph', value: 'malayalam' },
          { title: 'Heading', value: 'h2' },
          { title: 'Subheading', value: 'h3' },
        ],
        lists: [
          { title: 'Bullets', value: 'bullet' },
          { title: 'Numbered', value: 'number' },
        ],
        marks: {
          decorators: [
            { title: 'Bold', value: 'strong' },
            { title: 'Italic', value: 'em' },
          ],
          annotations: [
            {
              name: 'link',
              title: 'Link',
              type: 'object',
              fields: [
                defineField({
                  name: 'href',
                  title: 'Address',
                  type: 'url',
                  validation: (rule) =>
                    rule
                      .required()
                      .uri({ scheme: ['https', 'mailto', 'tel'], allowRelative: false }),
                }),
              ],
            },
          ],
        },
      }),
    ],
  });

export const linkList = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'object',
        fields: [
          defineField({
            name: 'label',
            title: 'Label',
            type: 'string',
            validation: (r) => r.required(),
          }),
          defineField({
            name: 'url',
            title: 'Address',
            type: 'url',
            validation: (r) =>
              r.required().custom((v) => (v && HTTPS.test(v) ? true : 'Must start with https://')),
          }),
        ],
        preview: { select: { title: 'label', subtitle: 'url' } },
      }),
    ],
  });
