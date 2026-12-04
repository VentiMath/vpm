declare function createUI(options?: createUI.UIOptions): createUI.UI;
declare namespace createUI {
 interface UIOptions {width?: number; wrap?: boolean;}
 interface Column {text: string; width?: number; align?: 'left'|'right'|'center'; padding?: readonly number[]; border?: boolean;}
 type ColumnArray = Column[] & {span?: boolean};
 class UI {
  constructor(options?: UIOptions);
  width: number;
  wrap: boolean;
  rows: ColumnArray[];
  div(...columns: (Column|string)[]): ColumnArray;
  span(...columns: (Column|string)[]): void;
  resetOutput(): void;
  toString(): string;
  columnWidths(columns: ColumnArray): number[];
  measurePadding(text: string): number[];
 }
 const cliui: typeof createUI;
}
export = createUI;
