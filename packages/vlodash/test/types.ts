import _ = require('vlodash');
import equal = require('vlodash/isEqual');
const rows = [{ id: "a", time: 17 }];
const row: number | undefined = _.find(rows, { id: 'a' })?.time;
const labels: string[] = _.map(rows, item => item.id);
const merged = _.merge({}, { settings: true }, { layout: 'wide' });
const matches: boolean = equal(merged.layout, 'wide');
const delayed = _.debounce((n: number) => n + 1, 10);
const value: number | undefined = delayed.flush();
delayed.cancel();
// @ts-expect-error The original argument types must survive the wrapper.
delayed('wrong');
// @ts-expect-error Unimplemented helpers stay outside the public API.
_.chain(rows);
const totals: number = _.countBy(rows, 'time')[17];
// @ts-expect-error Only properties in the row type can be selected.
_.countBy(rows, 'missing');
