export interface ISuffixLookupOptions {
  allowIcannDomains: boolean;
  allowPrivateDomains: boolean;
}
export interface IPublicSuffix {
  isIcann: boolean | null;
  isPrivate: boolean | null;
  publicSuffix: string | null;
}
export interface IResult extends IPublicSuffix {
  hostname: string | null;
  isIp: boolean | null;
  domain: string | null;
  domainWithoutSuffix: string | null;
  subdomain: string | null;
  isSpecialUse: boolean | null;
}
export interface IOptions extends ISuffixLookupOptions {
  detectIp: boolean;
  extractHostname: boolean;
  validateHostname: boolean;
  mixedInputs: true;
  detectSpecialUse: false;
  validHosts: null;
  extraSuffixes: null;
}
export declare const enum FLAG {
  HOSTNAME,
  IS_VALID,
  PUBLIC_SUFFIX,
  DOMAIN,
  SUB_DOMAIN,
  ALL,
}
export declare function setDefaults(
  options?: Partial<IOptions> | null,
): IOptions;
export declare function getEmptyResult(): IResult;
export declare function resetResult(out: IResult): void;
export declare function fastPathLookup(
  host: string,
  rules: ISuffixLookupOptions,
  out: IPublicSuffix,
): boolean;
export declare function parseImpl(
  value: string,
  step: FLAG,
  lookup: (
    host: string,
    rules: ISuffixLookupOptions,
    out: IPublicSuffix,
  ) => unknown,
  options: Partial<IOptions> | undefined,
  out: IResult,
): IResult;
