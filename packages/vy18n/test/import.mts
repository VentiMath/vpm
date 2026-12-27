import create, { type Messages } from "vy18n";
const messages: Messages = create({
  directory: "locales",
  locale: "fr",
  updateFiles: false,
});
const text: string = messages.__n("save", "save", 2);
void text;
// @ts-expect-error only read-only mode
create({ updateFiles: true });
