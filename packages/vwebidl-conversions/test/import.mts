import c from "vwebidl-conversions";
const result: number = c["unsigned long"](1, { enforceRange: true });
const array: Uint16Array = c.Uint16Array(1, { allowShared: true });
const buffer: ArrayBufferLike | ArrayBufferView = c.BufferSource(array);
// @ts-expect-error integer conversions return numbers
const bad: string = c.short(5);
