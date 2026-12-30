import * as core from "@tiptap/core";
import api from "./image.cjs";
export const Image = api.bind(core);
export const inputRegex = api.inputRegex;
export default Image;
