export type ConfigType = 'string'|'number'|'boolean';
export type ConfigValuePrimitive = string|number|boolean;
export type ConfigValueArray = string[]|number[]|boolean[];
export type ConfigValue = ConfigValuePrimitive|ConfigValueArray;
type Scalar<T extends ConfigType> = T extends 'string'?string:T extends 'number'?number:boolean;
export type ValidValue<T extends ConfigType=ConfigType,M extends boolean=boolean> = M extends true?Scalar<T>[]:Scalar<T>;
export type ReadonlyArrays = readonly string[]|readonly number[];
export type ValidOptions<T extends ConfigType> = T extends 'boolean'?undefined:readonly Scalar<T>[];
export type ConfigOption<T extends ConfigType=ConfigType,M extends boolean=boolean,O extends ValidOptions<T>|undefined=ValidOptions<T>|undefined> = {
 type:T; multiple?:M; short?:string; description?:string;
 default?:M extends true?readonly Scalar<T>[]:Scalar<T>;
 hint?:T extends 'boolean'?undefined:string;
 validOptions?:O; validate?:(value:unknown)=>boolean;
 delim?:M extends true?string:undefined;
};
export type ConfigOptionMeta<T extends ConfigType,M extends boolean,O extends ConfigOption<T,M>=ConfigOption<T,M>> = Omit<O,'type'> & {type?:T};
export type ConfigMetaSet<T extends ConfigType,M extends boolean> = Record<string,ConfigOptionMeta<T,M>>;
export type ConfigSet = Record<string,ConfigOption>;
export type ConfigSetFromMetaSet<T extends ConfigType,M extends boolean,S extends ConfigMetaSet<T,M>> = {[K in keyof S]:S[K]&{type:T;multiple:M}};
type Choice<F extends ConfigOption> = F extends {validOptions:readonly (infer V)[]}?V:Scalar<F['type']>;
export type OptionsResults<C extends ConfigSet> = {[K in keyof C]:(C[K] extends {multiple:true}?Choice<C[K]>[]:Choice<C[K]>) | (C[K] extends {default:infer D}?undefined extends D?undefined:never:undefined)};
export type Parsed<C extends ConfigSet> = {values:OptionsResults<C>;positionals:string[]};
export type Unwrap<J> = J extends Jack<infer C>?C:never;
export type ParseArgsDefault = string|boolean|string[]|boolean[];
export type ParseArgsOption = {type:'string'|'boolean';short?:string;multiple?:boolean;default?:ParseArgsDefault};
export type ParseArgsOptions = Record<string,ParseArgsOption>;
export interface JackOptions {allowPositionals?:boolean;envPrefix?:string;env?:Record<string,string|undefined>;usage?:string;stopAtPositional?:boolean;stopAtPositionalTest?:(value:string)=>boolean;}
export interface Row {text:string;left?:string;type?:string;skipLine?:boolean;}
export interface Heading extends Row {type:'heading';level:number;pre?:boolean;}
export interface Description extends Row {type:'description';pre?:boolean;}
export type TextRow = Heading|Description;
export type UsageField = TextRow|{type:'config';name:string;value:ConfigOption};
export class Jack<C extends ConfigSet={}> {
 constructor(options?:JackOptions);
 readonly definitions:C;
 readonly shorts:Record<string,string>;
 readonly jackOptions:JackOptions;
 readonly usageFields:UsageField[];
 flag<const F extends ConfigMetaSet<'boolean',false>>(fields:F):Jack<C&ConfigSetFromMetaSet<'boolean',false,F>>;
 flagList<const F extends ConfigMetaSet<'boolean',true>>(fields:F):Jack<C&ConfigSetFromMetaSet<'boolean',true,F>>;
 opt<const F extends ConfigMetaSet<'string',false>>(fields:F):Jack<C&ConfigSetFromMetaSet<'string',false,F>>;
 optList<const F extends ConfigMetaSet<'string',true>>(fields:F):Jack<C&ConfigSetFromMetaSet<'string',true,F>>;
 num<const F extends ConfigMetaSet<'number',false>>(fields:F):Jack<C&ConfigSetFromMetaSet<'number',false,F>>;
 numList<const F extends ConfigMetaSet<'number',true>>(fields:F):Jack<C&ConfigSetFromMetaSet<'number',true,F>>;
 addFields<const F extends ConfigSet>(fields:F):Jack<C&F>;
 heading(text:string,level?:1|2|3|4|5|6,options?:{pre?:boolean}):this;
 description(text:string,options?:{pre?:boolean}):this;
 parse(args?:string[]):Parsed<C>;
 parseRaw(args:string[]):Parsed<C>;
 validate(value:unknown):asserts value is OptionsResults<C>;
 setConfigValues(values:Partial<OptionsResults<C>>,source?:string):this;
 loadEnvDefaults():void;
 applyDefaults(parsed:Parsed<C>):void;
 writeEnv(parsed:Parsed<C>):void;
 usage():string;
 usageMarkdown():string;
 toJSON():ConfigSet;
}
export function jack(options?:JackOptions):Jack<{}>;
export function isConfigType(value:unknown):value is ConfigType;
export function isConfigOptionOfType<T extends ConfigType,M extends boolean>(value:unknown,type:T,multiple:M):value is ConfigOption<T,M>;
export function isConfigOption<T extends ConfigType,M extends boolean>(value:unknown,type:T,multiple:M):value is ConfigOption<T,M>;
