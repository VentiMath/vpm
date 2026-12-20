type WebType<K extends string> =
  typeof globalThis extends Record<K, { prototype: infer T }> ? T : never;
export declare function handleAuthCallback(
  request: WebType<"Request">,
): Promise<WebType<"Response">>;
