declare function stripAnsi(text: string): string;
declare namespace stripAnsi {
 /** Lossless plain/control pieces for layout; true marks a recognized control. */
 function segments(text: string): Array<[text: string, control: boolean]>;
}
export default stripAnsi;
