import MagicString, {
  MagicString as Named,
  type DecodedSourceMap,
} from "vmagic-string";
const s: Named = new MagicString("css").overwrite(0, 3, "css");
const decoded: DecodedSourceMap = s.generateDecodedMap({
  includeContent: true,
});
const text: string = s.toString();
// @ts-expect-error resolution must be boolean or boundary
s.generateMap({ hires: "word" });
