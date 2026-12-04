'use strict';
const terminal=require('./terminal.cjs');
const spaces=count=>' '.repeat(Math.max(0,count));
function dimension(value,label){if(!Number.isSafeInteger(value)||value<0||value>1000000)throw new RangeError(label+' must be an integer between 0 and 1000000');return value;}
function padding(column){const p=column.padding||[];return [0,1,2,3].map(i=>dimension(p[i]??0,'padding'));}
class UI{
 constructor(options={}){this.width=dimension(options.width===undefined||options.width===0?(process.stdout.columns||80):options.width,'width');this.wrap=options.wrap!==false;this.rows=[];}
 measurePadding(text){const plain=terminal.strip(text);return [0,plain.length-plain.trimEnd().length,0,plain.length-plain.trimStart().length];}
 colFromString(text){return {text,padding:this.measurePadding(text)};}
 shouldApplyLayoutDSL(...columns){return this.wrap&&columns.length===1&&typeof columns[0]==='string'&&/[\n\t]/.test(columns[0]);}
 applyLayoutDSL(text){const rows=text.split('\n').map(line=>line.split('\t'));const first=Math.min(Math.floor(this.width/2),Math.max(0,...rows.filter(r=>r.length>1).map(r=>terminal.width(r[0]))));let result;
  for(const cells of rows){const row=cells.map(text=>this.colFromString(text));if(cells.length>1)row[0].width=first;this.rows.push(row);result=row;}return result;
 }
 div(...columns){if(this.shouldApplyLayoutDSL(...columns))return this.applyLayoutDSL(columns[0]);const row=(columns.length?columns:['']).map(column=>typeof column==='string'?this.colFromString(column):{...column,padding:column.padding?.slice()});this.rows.push(row);return row;}
 span(...columns){this.div(...columns).span=true;}
 resetOutput(){this.rows=[];}
 columnWidths(row){const flexible=row.filter(c=>!c.width).length;const available=this.width-row.reduce((n,c)=>n+(c.width?dimension(c.width,'column width'):0),0);
  return row.map(c=>{if(!this.wrap)return c.width?dimension(c.width,'column width'):terminal.width(c.text||'');const p=padding(c);return c.width?dimension(c.width,'column width'):Math.max(p[1]+p[3]+(c.border?4:0)+1,Math.floor(available/Math.max(1,flexible)));});
 }
 negatePadding(column){const p=padding(column);return (column.width||0)-p[1]-p[3]-(column.border?4:0);}
 rasterize(row){const widths=this.columnWidths(row);return row.map((column,index)=>{const p=padding(column),outer=widths[index],inner=Math.max(this.wrap?1:0,outer-p[1]-p[3]-(column.border?4:0));const text=String(column.text??'');
   const body=this.wrap?terminal.wrap(text,inner):text.split('\n');
   const rendered=body.map(line=>{if(!line&&column.border)return spaces(outer);const slack=Math.max(0,inner-terminal.width(line));const before=column.align==='right'?slack:column.align==='center'?Math.floor(slack/2):0;return spaces(p[3])+(column.border?'| ':'')+spaces(before)+line+spaces(slack-before)+(column.border?' |':'')+spaces(p[1]);});
   if(column.border){rendered.unshift(spaces(p[3])+'.'+'-'.repeat(Math.max(0,outer-p[1]-p[3]-2))+'.'+spaces(p[1]));rendered.push(spaces(p[3])+"'"+'-'.repeat(Math.max(0,outer-p[1]-p[3]-2))+"'"+spaces(p[1]));}
   return [...Array(p[0]).fill(spaces(outer)),...rendered,...Array(p[2]).fill(spaces(outer))];
  });
 }
 renderInline(source,previous){if(!previous?.span)return source;const previousWidth=terminal.width(previous.text);const leading=terminal.width(source)-terminal.width(source.trimStart());if(!this.wrap){previous.hidden=true;return previous.text+source;}if(leading>=previousWidth){previous.hidden=true;return previous.text+spaces(leading-previousWidth)+source.trimStart();}return source;}
 rowToString(row,lines){const blocks=this.rasterize(row),widths=blocks.map(block=>Math.max(0,...block.map(terminal.width))),height=Math.max(0,...blocks.map(b=>b.length));for(let y=0;y<height;y++){let line=blocks.map((block,x)=>block[y]===undefined?spaces(widths[x]):block[y]+spaces(widths[x]-terminal.width(block[y]))).join('').trimEnd();if(y===0)line=this.renderInline(line,lines.at(-1));lines.push({text:line,span:!!row.span});}return lines;}
 toString(){const lines=[];for(const row of this.rows)this.rowToString(row,lines);return lines.filter(l=>!l.hidden).map(l=>l.text).join('\n');}
}
function cliui(options){return new UI(options);}
// A callable CJS/default alias keeps the app's jackspeak 3 caller working while
// named cliui/UI exports support the current jackspeak 4 API.
module.exports=Object.assign(cliui,{cliui,UI});
