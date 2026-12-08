export interface Range { start: number; end: number }
export interface Result { code: number; type: string; ranges: readonly Range[] }
export interface RangeWithIndex extends Range { index: number }
/** code: 1 = malformed members, 2 = unsatisfiable members, 3 = both. */
export function parse(size: number, text: string): Result;
export function format(value: Pick<Result, 'type' | 'ranges'>): string;
export function combineRanges(ranges: readonly Range[]): readonly RangeWithIndex[];
