import { accent, scale } from "./tokens";

export default {
  name: "demo",
  tokens: { accent, space: scale[2] },
} satisfies { name: string; tokens: { accent: string; space: number } };
