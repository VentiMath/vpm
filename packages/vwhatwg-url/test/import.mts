import {
  URL,
  URLSearchParams,
  parseURL,
  serializeURL,
  type URLRecord,
} from "vwhatwg-url";
const search: URLSearchParams = new URL("https://example.org/").searchParams;
const record: URLRecord | null = parseURL("https://example.org/?q=test");
const url: string = serializeURL(record!, true);
const entries: [string, string][] = [...search];
