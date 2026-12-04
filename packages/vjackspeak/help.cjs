'use strict';
const {cliui}=require('visaacs-cliui');
const {basename}=require('node:path');
function normalize(input,pre=false){
 const source=String(input);
 if(pre)return source.split('\n').map(line=>'\u200b'+line).join('\n');
 const parts=source.split(/^\s*```\s*$/gm);
 return parts.map((part,index)=>{
  if(index%2){const lines=part.replace(/^\n|\n$/g,'').split('\n');const indents=lines.filter(l=>/^\s+\S/.test(l)).map(l=>l.match(/^\s*/)[0].length);const indent=indents.length?Math.min(...indents):0;return '\n```\n'+lines.map(l=>'\u200b'+l.slice(indent)).join('\n')+'\n```\n';}
  const output=[];for(const raw of part.trim().split('\n')){const line=raw.trim().replace(/[ \t]+/g,' ');if(!line){if(output.length&&output.at(-1)!=='')output.push('');}else if(output.length&&output.at(-1)&&!/^[-*]/.test(line)){output[output.length-1]+=' '+line;}else output.push(line);}return output.join('\n').trim();
 }).join('\n');
}
const inline=(s,pre=false)=>{const text=normalize(s,pre).replace(/[\s\u200b]+/g,' ').trim();return pre?'`'+text+'`':text;};
const md=(s,pre=false)=>{const text=normalize(s,pre).replace(/\\/g,'\\\\');return pre?'```\n'+text.replace(/\u200b/g,'')+'\n```':text.replace(/\u200b/g,'').trim();};
function synopsis(jack){
 if(jack.jackOptions.usage)return jack.jackOptions.usage;
 const groups=[[],[],[],[]];for(const [name,field] of Object.entries(jack.definitions)){const hint=field.hint||name;if(field.short){if(field.type==='boolean')groups[0].push(field.short);else groups[1].push('--'+field.short+'=<'+hint+'>');}else groups[field.type==='boolean'?2:3].push('--'+name+(field.type==='boolean'?'':'=<'+hint+'>'));}
 return [basename(String(process.argv[1])),...(groups[0].length?['-'+groups[0].join('')]:[]),...groups.slice(1).flat()].join(' ');
}
function prepare(jack,width){
 const fields=jack.usageFields,first=fields[0]?.type==='heading'?fields.shift():undefined,description=fields[0]?.type==='description'?fields.shift():undefined;
 const cap=Math.max(12,Math.min(26,Math.floor(width/3)));let columns=8,prior;const rows=[];
 for(const field of fields){
  if(field.type!=='config'){if(prior)prior.skip=true;prior=undefined;rows.push(field);continue;}
  const value=field.value,hint=value.hint||(value.type==='number'?'n':field.name),boolean=value.type==='boolean';
  const label=(value.short?'-'+value.short+(boolean?' ':'<'+hint+'> '):'')+'--'+field.name+(boolean?'':'=<'+hint+'>');
  const separator=value.description?.includes('\n')?'\n\n':'\n';const additions=[];
  if(value.validOptions?.length)additions.push('Valid options: '+value.validOptions.map(v=>JSON.stringify(v)).join(', '));
  if(value.multiple)additions.push('Can be set multiple times');
  const text=[normalize(value.description||''),...additions].filter(Boolean).join(separator);
  const row={type:'config',label,text,skip:text.length>width-cap};if(prior&&label.length>cap)prior.skip=true;prior=row;
  if(label.length+4<cap)columns=Math.max(columns,label.length+4);rows.push(row);
 }
 return {first,description,rows,columns};
}
function text(jack){
 const width=Math.min(process.stdout.columns??80,80),ui=cliui({width}),parts=prepare(jack,width);let level=1;
 const line=(text,left=0,bottom=0)=>ui.div({text,padding:[0,0,bottom,left]});
 if(parts.first)line(normalize(parts.first.text,parts.first.pre));
 line('Usage:');line(synopsis(jack),2);line('');
 if(parts.description){line(normalize(parts.description.text,parts.description.pre));line('');}
 for(const row of parts.rows){
  if(row.type==='config'){
   const left=2*(Math.max(2,level)-1);
   if(row.label.length>parts.columns-3){line(row.label,left);line(row.text,parts.columns);}else ui.div({text:row.label,width:parts.columns,padding:[0,1,0,left]},{text:row.text,padding:[0,0,0,0]});
   if(row.skip)line('');
  }else if(row.type==='heading'){level=row.level;line(normalize(row.text,row.pre),2*(level-1),level<=2?1:0);}
  else line(normalize(row.text,row.pre),2*level,1);
 }
 return ui.toString();
}
function markdown(jack){
 const parts=prepare(jack,80),out=[];let level=1;
 if(parts.first)out.push('# '+inline(parts.first.text,parts.first.pre));
 out.push('Usage:',md(synopsis(jack),true));if(parts.description)out.push(md(parts.description.text,parts.description.pre));
 for(const row of parts.rows){if(row.type==='config'){out.push('#'.repeat(Math.max(2,level+1))+' '+inline(row.label,true));if(row.text)out.push(md(row.text));}else if(row.type==='heading'){level=row.level;out.push('#'.repeat(level)+' '+inline(row.text,row.pre));}else out.push(md(row.text,row.pre));}
 return out.join('\n\n')+'\n';
}
module.exports={text,markdown,normalize};
