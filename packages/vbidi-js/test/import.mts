import make from "vbidi-js";
const [line] = make().getEmbeddingLevels("123", "rtl").paragraphs;
const level: 0 | 1 = line.level;
