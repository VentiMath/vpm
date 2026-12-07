/** Node-style lowercase, own request header fields. */
export interface RequestLike { readonly headers: Readonly<Record<string,string|readonly string[]|undefined>>; }
export interface NormalizeOptions { lookup?: (value:string)=>string|string[]|undefined; }
export type ParameterValue=(key:string,value:string)=>string;
export interface TypeIsOptions extends NormalizeOptions {parameterValue?:ParameterValue;}
export declare function hasBody(request:RequestLike):boolean;
export declare function DEFAULT_LOOKUP(value:string):string|string[]|undefined;
export declare function normalize(value:string,options?:NormalizeOptions):string|string[];
export declare function match(expected:string):(actual:string)=>boolean;
export declare function DEFAULT_PARAMETER_VALUE(key:string,value:string):string;
export declare class TypeIs {
  constructor(types:readonly string[],options?:TypeIsOptions);
  is(value:string):string|undefined;
  request(request:RequestLike):string|undefined;
  contentType(value:{type:string;parameters:Record<string,string>}):string|undefined;
}
