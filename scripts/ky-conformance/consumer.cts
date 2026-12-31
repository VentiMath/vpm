import ky, { HTTPError, isHTTPError, replaceOption, type Options } from "vky";
import old, {
  HTTPError as LegacyError,
  isHTTPError as isLegacyError,
  type Options as LegacyOptions,
  type NormalizedOptions as LegacyNormalized,
} from "vky/legacy";
const client = ky.create({
  baseUrl: "https://example.test",
  hooks: {
    beforeRequest: [
      ({ request }) => {
        request.headers.set("test", "a");
      },
    ],
    beforeRetry: [
      ({ retryCount }) => {
        if (retryCount > 1) return ky.stop;
      },
    ],
  },
});
const result: Promise<{ id: string }> = client
  .get("item", { searchParams: { id: 1 } })
  .json<{ id: string }>();
const opts: Options = {
  hooks: { beforeRequest: replaceOption([]) },
  retry: { limit: 2, shouldRetry: ({ error }) => isHTTPError(error) },
};
void result;
void opts;
const app = old.create({
  prefixUrl: "https://example.test/api/",
  hooks: {
    beforeRequest: [async (request) => new Request(request)],
    beforeError: [(error) => error],
  },
});
async function call() {
  try {
    return await app
      .post("signup", { json: { name: "Ada" } })
      .json<{ ok: boolean }>();
  } catch (e) {
    if (e instanceof LegacyError) {
      const body = await e.response.json();
      void body;
    }
    throw e;
  }
}
void call;
void HTTPError;
// @ts-expect-error modern entry deliberately rejects the old URL option
ky.create({ prefixUrl: "https://example.test" });
// @ts-expect-error unverified progress callbacks are not advertised
ky("https://example.test", { onDownloadProgress() {} });
// @ts-expect-error Standard Schema validation is not advertised
client.get("x").json({});

// Both the shortcut and the awaited response support an explicit body type.
async function reader(options?: LegacyOptions) {
  type Item = { id: string };
  const item: Item = await (await app.get<Item>("item")).json();
  const response = await app.get("other", options);
  const other: Item = await response.json<Item>();
  const raw = await response.json();
  // @ts-expect-error untyped JSON must be narrowed by the caller
  const unchecked: Item = raw;
  const failure = new LegacyError(
    new Response(),
    new Request("https://example.test"),
    options as LegacyNormalized,
  );
  if (isLegacyError(failure)) {
    const details = await failure.response.json<{ message: string }>();
    failure.options.headers.set("x-error", details.message);
  }
  return [item, other, unchecked];
}
void reader;
old.extend({
  hooks: {
    beforeRequest: [
      (request, options) => {
        const body: LegacyNormalized = options;
        body.headers.set("x-path", request.url);
        // @ts-expect-error modern hook state is not a legacy Request
        request.request.headers.set("x-path", "");
      },
    ],
    beforeRetry: [
      ({ options }) => {
        const limit: number = options.retry.limit;
        void limit;
      },
    ],
    beforeError: [
      (error) => {
        void error.options.prefixUrl;
        return error;
      },
    ],
  },
});
