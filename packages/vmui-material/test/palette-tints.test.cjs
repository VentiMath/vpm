'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {peer}=require('../../../scripts/mui-material-conformance/paths.cjs');
const h=peer('react').createElement,render=peer('react-dom/server').renderToStaticMarkup;
const M=require(require('../../../scripts/mui-material-conformance/prepare.cjs'));
for(const cssVariables of [false,true]){
 test('borders and selected controls work without relative color syntax, variables='+cssVariables,()=>{
  const theme=M.createTheme({cssVariables,palette:{primary:{main:'#123456'}}});
  for(const [control,props] of [
   ['Button',{variant:'outlined'}],['ToggleButton',{value:'a',selected:true,color:'primary'}],
   ['ListItemButton',{selected:true}],['MenuItem',{selected:true}],
   ['PaginationItem',{page:1,selected:true,color:'primary',variant:'outlined'}],
  ]){
   const html=render(h(M.ThemeProvider,{theme},h(M[control],props)));
   const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('').replace(/\s+/g,'');
   assert.equal(css.includes('rgb(from'),false,control);
   const channel=cssVariables?'rgba(var(--mui-palette-primary-mainChannel':'rgba(18,52,86,';
   assert.ok(css.includes('background-color:'+channel),control+' tint');
   if(props.variant==='outlined')assert.ok(css.includes('border:1pxsolid'+channel),control+' border');
   if(cssVariables&&control==='ListItemButton'){
    assert.ok(css.includes('var(--mui-palette-action-selectedOpacity'));
    assert.ok(css.includes('var(--mui-palette-action-focusOpacity'));
   }
  }
 });
}
