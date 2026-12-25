import { defineField, defineType } from "sanity";

export const tripPhoto = defineType({
  name: "tripPhoto",
  title: "Trip Photo",
  type: "document",
  fields: [
    defineField({
      name: "tripSlug",
      title: "Trip",
      type: "string",
      description: "Slug of the trip this photo belongs to (e.g. 2026-southeast-asia)",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "photo",
      title: "Photo",
      type: "image",
      options: { hotspot: true },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "caption",
      title: "Caption",
      type: "string",
    }),
    defineField({
      name: "order",
      title: "Order",
      type: "number",
      description: "Lower numbers appear first",
    }),
  ],
  orderings: [
    {
      title: "Order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "tripSlug", media: "photo", subtitle: "caption" },
  },
});
