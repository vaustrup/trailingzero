// Every story and tool on the site, collected from the `meta.ts` file next to each page:
//   src/routes/stories/<slug>/meta.ts                 → /stories/<slug>/
//   src/routes/tools/<category>/<tool>/meta.ts        → /tools/<category>/<tool>/
// Add a page with a meta.ts and it shows up on the home page and in the lists by itself.
import { at } from './at';
import { categories, categoryBySlug, type Category } from './categories';

export type StoryMeta = {
  title: string;
  /** Publication date, YYYY-MM-DD. Lists are sorted by it, newest first. */
  date: string;
  /** Date of the last real change, YYYY-MM-DD; shown as "Updated …" only when later than `date`. */
  updated?: string;
  /** A category slug from categories.ts. */
  category: string;
  /** The story's opening paragraph. The story page shows it as its opener (render {meta.summary}),
   *  and its card shows the same words, so the two always match. */
  summary: string;
  /** Image for the list card: a path under static/, e.g. /stories/<slug>/img/x.webp
   *  For a screenshot, give one per theme: `image` (light) and `imageDark`. */
  image?: `/${string}`;
  imageDark?: `/${string}`;
  imageAlt?: string;
  /** Picture for link previews, if not `image`: a JPEG about 1200 × 630, which every service can show. */
  preview?: `/${string}`;
};
export type ToolMeta = {
  title: string;
  summary: string;
  /** Shown on the home page. */
  featured?: boolean;
  /** Picture for the card: a path under static/, e.g. /tools/<category>/<tool>/card-light.jpg.
   *  For a screenshot, give one per theme: `image` (light) and `imageDark`. */
  image?: `/${string}`;
  imageDark?: `/${string}`;
  imageAlt?: string;
  /** Picture for link previews, if not `image`: a JPEG about 1200 × 630, which every service can show. */
  preview?: `/${string}`;
  /** Order within its category, lowest first (default 100). */
  order?: number;
};

type Pictures = { image?: string; imageDark?: string; preview?: string };
export type Story = Omit<StoryMeta, keyof Pictures> & Pictures & { slug: string; url: string; cat: Category };
export type Tool = Omit<ToolMeta, keyof Pictures> & Pictures & { slug: string; url: string; category: string; cat: Category };

const storyFiles = import.meta.glob<StoryMeta>('/src/routes/stories/*/meta.ts', { eager: true, import: 'meta' });
const toolFiles = import.meta.glob<ToolMeta>('/src/routes/tools/*/*/meta.ts', { eager: true, import: 'meta' });

/** The card's pictures, with the site's folder in front; the preview's goes behind the full address instead. */
const pictures = (m: StoryMeta | ToolMeta): Pictures => ({ image: m.image && at(m.image), imageDark: m.imageDark && at(m.imageDark), preview: m.preview ?? m.image });

function cat(slug: string, where: string): Category {
  const c = categoryBySlug(slug);
  if (!c) throw new Error(`${where}: unknown category "${slug}" (see src/lib/site/categories.ts)`);
  return c;
}

export const stories: Story[] = Object.entries(storyFiles)
  .map(([path, m]) => {
    const slug = path.split('/').at(-2)!;
    const ymd = /^\d{4}-\d{2}-\d{2}$/;
    if (!ymd.test(m.date)) throw new Error(`${path}: date must be YYYY-MM-DD`);
    if (m.updated !== undefined && !ymd.test(m.updated)) throw new Error(`${path}: updated must be YYYY-MM-DD`);
    if (categoryBySlug(slug)) throw new Error(`${path}: a story can't have the same address as a category`);
    return { ...m, ...pictures(m), slug, url: at(`/stories/${slug}/`), cat: cat(m.category, path) };
  })
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

export const tools: Tool[] = Object.entries(toolFiles)
  .map(([path, m]) => {
    const [category, slug] = path.split('/').slice(-3, -1);
    return { ...m, ...pictures(m), slug, category, url: at(`/tools/${category}/${slug}/`), cat: cat(category, path) };
  })
  .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title));

/** Categories with at least one story (or tool), in the order of categories.ts. */
export const storyCategories = categories.filter((c) => stories.some((s) => s.category === c.slug));
export const toolCategories = categories.filter((c) => tools.some((t) => t.category === c.slug));

export const fmtDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
