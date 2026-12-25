import { error } from '@sveltejs/kit';
import { categoryBySlug } from '#lib/site/categories.ts';
import { toolCategories } from '#lib/site/content.ts';

// one list per category, e.g. /tools/sports/ (only for categories that have tools)
export const entries = () => toolCategories.map((c) => ({ category: c.slug }));

export const load = ({ params }) => {
  const category = categoryBySlug(params.category);
  if (!category) error(404, 'Unknown category');
  return { category };
};
