import { error } from '@sveltejs/kit';
import { categoryBySlug } from '#lib/site/categories.ts';
import { storyCategories } from '#lib/site/content.ts';

// one list per category, e.g. /stories/sports/ (only for categories that have stories)
export const entries = () => storyCategories.map((c) => ({ category: c.slug }));

export const load = ({ params }) => {
  const category = categoryBySlug(params.category);
  if (!category) error(404, 'Unknown category');
  return { category };
};
