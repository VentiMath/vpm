import clip from "vslice-ansi";
const label: string = clip("🔧 sync", 2, 7);
void label;
// @ts-expect-error column bounds are numeric
clip("build", "2");
