export type PathParams = Record<string, string>;
export type Match =
  | { matches: true; params: PathParams }
  | { matches: false; params: PathParams };
export declare function matchRequestUrl(
  url: URL,
  path: string,
  baseUrl?: string,
): Match;
export declare class HttpResponse extends Response {
  static json(value: unknown, init?: ResponseInit): HttpResponse;
}
export interface ResolverInput {
  request: Request;
  requestId: string;
  params: PathParams;
}
export type Resolver = (
  input: ResolverInput,
) => Response | void | Promise<Response | void>;
export interface HttpHandler {
  readonly info: { method: string; path: string; header: string };
  run(input: {
    request: Request;
    requestId: string;
    resolutionContext?: { baseUrl?: string };
  }): Promise<null | {
    handler: HttpHandler;
    request: Request;
    requestId: string;
    response: Response | void;
    parsedResult: { match: { matches: true; params: PathParams } };
  }>;
}
export declare const http: Readonly<
  Record<
    "get" | "post" | "put" | "delete",
    (path: string, resolver: Resolver) => HttpHandler
  >
>;
