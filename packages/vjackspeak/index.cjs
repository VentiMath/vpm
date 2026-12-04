'use strict';
const {parseArgs,inspect}=require('node:util');
const own=(value,key)=>Object.hasOwn(value,key);
const clone=value=>Array.isArray(value)?value.slice():value;
const copy=record=>Object.fromEntries(Object.entries(record).map(([k,v])=>[k,clone(v)]));
const isConfigType=type=>type==='string'||type==='number'||type==='boolean';
const isConfigOptionOfType=(o,type,multiple)=>!!o&&typeof o==='object'&&o.type===type&&(o.multiple??false)===multiple;
function validValue(value,field){return field.multiple?Array.isArray(value)&&value.every(v=>typeof v===field.type):typeof value===field.type;}
function isConfigOption(o,type,multiple){
 if(!isConfigOptionOfType(o,type,multiple)||!isConfigType(type))return false;
 if(o.short!==undefined&&(typeof o.short!=='string'||!/^[a-z0-9]$/i.test(o.short)))return false;
 for(const key of ['description','hint','delim'])if(o[key]!==undefined&&typeof o[key]!=='string')return false;
 if(type==='boolean'&&(o.hint!==undefined||o.validOptions!==undefined))return false;
 if(o.validate!==undefined&&typeof o.validate!=='function')return false;
 if(o.validOptions!==undefined&&(!Array.isArray(o.validOptions)||!o.validOptions.every(v=>typeof v===type)))return false;
 if(o.default!==undefined&&(!validValue(o.default,o)||o.validOptions&&!(multiple?o.default:[o.default]).every(v=>o.validOptions.includes(v))))return false;
 return true;
}
function fail(message,details={}){throw new Error(message,{cause:{code:'JACKSPEAK',...details}});}
class Jack{
 #defs=new Map();#shorts=new Map();#fields=[];#options;#native;#envDefaults=new Map();
 constructor(options={}){this.#options={...options};}
 get definitions(){return Object.assign(Object.create(null),Object.fromEntries([...this.#defs].map(([k,v])=>[k,copy(v)])));}
 get shorts(){return Object.assign(Object.create(null),Object.fromEntries([...this.#defs.keys()].map(name=>[name,name]).concat([...this.#shorts])));}
 get jackOptions(){return {...this.#options};}
 get usageFields(){return this.#fields.map(f=>f.type==='config'?{...f,value:copy(this.#defs.get(f.name))}:{...f});}
 #add(fields,type,multiple){
  if(!fields||typeof fields!=='object'||Array.isArray(fields))fail('Option definitions must be an object');
  // Stage an entire registration so a later invalid field cannot leave a
  // partially changed parser or take an otherwise available short option.
  const defs=new Map(this.#defs),shorts=new Map(this.#shorts),added=[];
  for(const [name,input] of Object.entries(fields)){
   if(!/^[a-z0-9][a-z0-9-]*$/i.test(name))fail('Invalid option name: '+name);
   if(defs.has(name)||shorts.has(name))fail('Option already defined: '+name);
   if(!input||typeof input!=='object'||Array.isArray(input))fail('Invalid option definition: '+name);
   const field=copy(input),kind=type??field.type,multi=multiple??field.multiple??false;
   if(type&&field.type!==undefined&&field.type!==type||multiple!==undefined&&field.multiple!==undefined&&field.multiple!==multiple)fail('Conflicting option type: '+name);
   field.type=kind;field.multiple=multi;
   if(!isConfigOption(field,kind,multi)||typeof multi!=='boolean')fail('Invalid option definition: '+name,{name,found:input});
   if(field.short){if(shorts.has(field.short)||defs.has(field.short)&&field.short!==name)fail('Short option already defined: '+field.short);shorts.set(field.short,name);}
   defs.set(name,field);added.push({type:'config',name});
  }
  this.#defs=defs;this.#shorts=shorts;this.#fields.push(...added);this.#native=undefined;return this;
 }
 flag(fields){return this.#add(fields,'boolean',false);}
 flagList(fields){return this.#add(fields,'boolean',true);}
 opt(fields){return this.#add(fields,'string',false);}
 optList(fields){return this.#add(fields,'string',true);}
 num(fields){return this.#add(fields,'number',false);}
 numList(fields){return this.#add(fields,'number',true);}
 addFields(fields){return this.#add(fields);}
 heading(text,level,{pre=false}={}){this.#fields.push({type:'heading',text:String(text),level:this.#fields.length?level??2:1,pre});return this;}
 description(text,options={}){this.#fields.push({type:'description',text:String(text),pre:!!options.pre});return this;}
 #check(name,value,field){
  if(!validValue(value,field))fail('Invalid value for '+name+', expected '+field.type+(field.multiple?'[]':''),{name,found:value,wanted:field.type});
  if(field.validOptions&&!(field.multiple?value:[value]).every(v=>field.validOptions.includes(v)))fail('Invalid value for '+name,{name,found:value,validOptions:field.validOptions});
  if(field.validate&&!field.validate(value))fail('Invalid value for '+name,{name,found:value});
 }
 validate(object){
  if(!object||typeof object!=='object'||Array.isArray(object))fail('Configuration values must be an object');
  for(const [name,value] of Object.entries(object)){const field=this.#defs.get(name);if(!field)fail('Unknown config option: '+name,{name});if(value!==undefined)this.#check(name,value,field);}
 }
 setConfigValues(values,source){
  try{this.validate(values);for(const name of Object.keys(values)){let base=name;while(base.startsWith('no-')){base=base.slice(3);if(this.#defs.get(base)?.type==='boolean')fail("do not set '"+name+"', instead set '"+base+"' as desired.",{name});}}}
  catch(error){if(error.cause)error.cause={...error.cause,path:source,source};throw error;}
  for(const [name,value] of Object.entries(values))if(value!==undefined)this.#defs.get(name).default=clone(value);
  return this;
 }
 #environment(){return this.#options.env??process.env;}
 #envName(name){return (this.#options.envPrefix+'_'+name.replace(/-/g,'_')).toUpperCase();}
 loadEnvDefaults(){
  const values=new Map();if(this.#options.envPrefix){const env=this.#environment();for(const [name,field] of this.#defs){const text=env[this.#envName(name)];if(text===undefined)continue;
   const parse=text=>field.type==='boolean'?text==='1':field.type==='number'?Number(text):text;
   const value=field.multiple?(text===''?[]:text.split(field.delim??'\n').map(parse)):parse(text);
   values.set(name,value);
  }}this.#envDefaults=values;
 }
 applyDefaults(parsed){for(const [name,field] of this.#defs){if(own(parsed.values,name))continue;const value=this.#envDefaults.has(name)?this.#envDefaults.get(name):field.default;if(value!==undefined){this.#check(name,value,field);parsed.values[name]=clone(value);}}}
 writeEnv(parsed){if(!this.#options.envPrefix)return;const env=this.#environment();for(const [name,value] of Object.entries(parsed.values)){const field=this.#defs.get(name);if(!field||value===undefined)continue;const format=v=>typeof v==='boolean'?v?'1':'0':String(v);env[this.#envName(name)]=field.multiple?value.map(format).join(field.delim??'\n'):format(value);}}
 #parseOptions(){if(this.#native)return this.#native;const result=Object.create(null);for(const [name,field] of this.#defs)result[name]={type:field.type==='boolean'?'boolean':'string',multiple:field.multiple,...(field.short?{short:field.short}:{})};for(const [name,field] of this.#defs)if(field.type==='boolean'&&!own(result,'no-'+name))result['no-'+name]={type:'boolean',multiple:field.multiple};return this.#native=result;}
 parseRaw(args){
  const tokens=parseArgs({args,options:this.#parseOptions(),strict:false,allowPositionals:true,tokens:true}).tokens;
  const values={},positionals=[];
  for(const token of tokens){
   if(token.kind==='option-terminator')continue;
   if(token.kind==='positional'){
    if(this.#options.allowPositionals===false)fail('Unexpected positional argument: '+token.value,{found:token.value});
    if(this.#options.stopAtPositional||this.#options.stopAtPositionalTest?.(token.value)){positionals.push(...args.slice(token.index));break;}
    positionals.push(token.value);continue;
   }
   let name=token.name,field=this.#defs.get(name),negative=false;
   if(name.startsWith('no-')){const base=this.#defs.get(name.slice(3));if(base?.type==='boolean'&&(!field||field.type==='boolean'&&field.multiple===base.multiple)){name=name.slice(3);field=base;negative=true;}}
   if(!field)fail("Unknown option '"+token.rawName+"'. To specify a positional argument starting with a '-', place it at the end of the command after '--', as in '-- "+token.rawName+"'",{found:token.rawName});
   let value;
   if(field.type==='boolean'){if(token.value!==undefined)fail('Flag '+token.rawName+' does not take a value, received '+inspect(token.value),{found:token});value=!negative;}
   else{if(token.value===undefined)fail('No value provided for '+token.rawName+', expected '+field.type,{name:token.rawName,wanted:field.type});value=field.type==='number'?Number(token.value):token.value;if(field.type==='number'&&Number.isNaN(value))fail('Invalid value '+inspect(token.value)+" provided for '"+token.rawName+"' option, expected number",{name:token.rawName,found:token.value,wanted:'number'});}
   if(field.multiple){if(!own(values,name))values[name]=[];values[name].push(value);}else values[name]=value;
  }
  this.validate(values);return {values,positionals};
 }
 parse(args=process.argv){const argv=args===process.argv?args.slice(process._eval?1:2):args;this.loadEnvDefaults();const result=this.parseRaw(argv);this.applyDefaults(result);this.writeEnv(result);return result;}
 usage(){return require('./help.cjs').text(this);}
 usageMarkdown(){return require('./help.cjs').markdown(this);}
 toJSON(){const output={};for(const [name,field] of this.#defs){const result={type:field.type};for(const key of ['multiple','delim','short','description','validate','validOptions','default','hint']){if(field[key]===undefined||key==='multiple'&&!field.multiple)continue;result[key]=key==='description'?require('./help.cjs').normalize(field[key]):clone(field[key]);}output[name]=result;}return output;}
 [inspect.custom](){return 'Jack '+inspect(this.toJSON());}
}
module.exports={Jack,jack:options=>new Jack(options),isConfigType,isConfigOptionOfType,isConfigOption};
