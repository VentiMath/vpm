import colors = require("vkleur");
import flat = require("vkleur/colors");
const strong = colors.bold;
const label: string = strong("ios");
const item: string = colors.cyan().underline("android");
flat.$.enabled = false;
flat.bgYellow(label);
