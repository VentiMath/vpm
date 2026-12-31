import _, { countBy, debounce } from 'vlodash';
import isEqual from 'vlodash/isEqual';
declare const pages: readonly { id: string; title?: string }[];
const counts = _.countBy(pages, 'title');
const duplicates = pages.filter(page => page.title && counts[page.title] > 1);
const grouped = countBy(duplicates, page => page.id);
const compare = debounce(isEqual, 20);
const ok: boolean | undefined = compare(grouped, counts);
const ids: string[] = _(3).times(i => String(i));
const merged: { theme: string } = _.merge({}, { theme: 'dark' });
// @ts-expect-error callback takes a page
countBy(pages, (value: number) => value);
// @ts-expect-error no ambient upstream types in the packed fixture
import type { Dictionary } from 'lodash';
