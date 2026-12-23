declare function bidiFactory(): bidiFactory.Direction;
declare namespace bidiFactory {
  type BaseLevel = 0 | 1;
  interface Paragraph {
    start: number;
    end: number;
    level: BaseLevel;
  }
  interface Direction {
    /** First strong direction in a paragraph, or null for neutral text. */
    firstStrong(text: string): BaseLevel | null;
    /** Only paragraph metadata. Inclusive offsets use UTF-16 code units. */
    getEmbeddingLevels(
      text: string,
      direction?: "ltr" | "rtl" | "auto",
    ): { paragraphs: Paragraph[] };
  }
}
export default bidiFactory;
