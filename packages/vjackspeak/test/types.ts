import {jack,Jack,Unwrap,OptionsResults,isConfigType} from '../index.cjs';
const parser=jack().flag({verbose:{short:'v'}}).num({count:{default:3}}).opt({mode:{validOptions:['plain','json'] as const,default:'plain'}}).optList({include:{}}).numList({scores:{default:[1,2]}});
const {values}=parser.parse([]);
const count:number=values.count;
const mode:'plain'|'json'=values.mode;
const verbose:boolean|undefined=values.verbose;
const scores:number[]=values.scores;
const include:string[]|undefined=values.include;
// @ts-expect-error absent default remains optional
const required:boolean=values.verbose;
// @ts-expect-error wrong default type
jack().num({bad:{default:'3'}});
// @ts-expect-error booleans have no validOptions
jack().flag({bad:{validOptions:[true]}});
// @ts-expect-error incompatible type metadata
jack().opt({bad:{type:'number'}});
const config:Partial<OptionsResults<Unwrap<typeof parser>>>={count:1,mode:'json'};
parser.setConfigValues(config);
const n=jack().addFields({names:{type:'string',multiple:true,default:['x']}}).parse().values.names;
const names:string[]=n;
const j:Jack=new Jack();j.validate({});
if(isConfigType('string'))j.usageMarkdown();
void [count,mode,verbose,scores,include,required,names];
