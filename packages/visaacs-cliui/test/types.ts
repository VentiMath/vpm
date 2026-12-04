import ui = require('../index.cjs');
const columns: ui.ColumnArray = [{text:'Math resources',padding:[0,0,0,2]}];
const layout: ui.UI = ui.cliui({width:80});
layout.div(...columns, 'Options');
layout.span({text:'--help',align:'right'});
const rendered: string = layout.toString();
new ui.UI().div(rendered);
ui().resetOutput();
// @ts-expect-error unsupported alignment
layout.div({text:'text',align:'up'});
// @ts-expect-error numeric text is not the declared API
layout.div({text:4});
void rendered;
