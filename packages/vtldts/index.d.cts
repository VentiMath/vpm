import type { IResult, IOptions } from "vtldts-core";
export declare function parse(
  value: string,
  options?: Partial<IOptions>,
): IResult;
type Field = (value: string, options?: Partial<IOptions>) => string | null;
export declare const getDomain: Field;
export declare const getPublicSuffix: Field;
export declare const getHostname: Field;
export declare const getSubdomain: Field;
export declare const getDomainWithoutSuffix: Field;
export declare const getFullDomain: Field;
