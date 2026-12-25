// The site's categories. `slug` is part of page addresses (/stories/<slug>/, /tools/<slug>/...),
// so keep it short and don't change it once pages are public; `name` can change freely.
export type Category = { slug: string; name: string };

export const categories: Category[] = [
  { slug: 'sports', name: 'Sports & Entertainment' },
  { slug: 'technology', name: 'Technology' },
  { slug: 'culture', name: 'Culture' },
  { slug: 'travel', name: 'Travel & Transport' }
];

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);
