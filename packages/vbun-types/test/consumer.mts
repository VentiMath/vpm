import {
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  jest,
  mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
if (import.meta.main) Bun.argv.push(import.meta.dir);
const task = Promise.withResolvers<number>();
const read = mock(async (topic: string, page = 1) => ({ topic, page }));
const api = { get: (key: string) => key.length };
beforeAll(() => {
  setSystemTime(new Date(0));
});
afterEach(() => {
  mock.restore();
  setSystemTime();
});
describe("reader", () => {
  it.each([
    ["groups", 1],
    ["rings", 3],
  ] as const)("reads %s/%d", async (topic, n) => {
    const fallback = read.getMockImplementation();
    if (fallback) read.mockImplementationOnce(fallback);
    read.mockResolvedValueOnce({ topic, page: n });
    await expect(read(topic, n)).resolves.toMatchObject({ page: n });
    const key: string = read.mock.calls[0][0];
    expect(read).toHaveBeenCalledWith(key, expect.any(Number));
    expect([key]).toEqual(
      expect.arrayContaining([expect.stringMatching(/s$/)]),
    );
    const result = read.mock.results[0];
    if (result.type === "return") (await result.value).topic.toUpperCase();
  });
  it.each([true, false])("toggling", (enabled) => {
    const spy = spyOn(api, "get").mockReturnValueOnce(enabled ? 1 : 0);
    task.resolve(api.get("demo"));
    spy.mockRestore();
  });
});
mock.module("virtual-api", () => ({ read }));
test("errors", async () => {
  const fail = jest.fn(async (id: number) => id);
  fail.mockRejectedValueOnce(Error("offline"));
  await expect(fail(1)).rejects.toThrow("offline");
  expect(fail).not.toHaveBeenCalledTimes(2);
});
// @ts-expect-error first parameter remains a string
read(42);
// @ts-expect-error spies preserve the method's return type
spyOn(api, "get").mockReturnValue("broken");
// @ts-expect-error unknown spy target
spyOn(api, "post");
// @ts-expect-error invalid assertion
expect(3).toBeSomewhere();
// @ts-expect-error arity of the call tuple
read.mock.calls[0][2];

// A session may omit host controls. Spying on one still preserves its arguments.
declare const host: {
  settings?(lease: string, changes: { open: boolean }): Promise<void>;
};
const update = spyOn(host, "settings");
expect(update.mock.calls[0][1].open).toBeTruthy();
it.each([
  ["loaded", { rows: [], loading: false }],
  ["waiting", { rows: [], loading: true }],
])("catalog %s", (_name, state) => {
  const mutable: { rows: string[]; loading: boolean } = state;
  expect(mutable.rows).toHaveLength(0);
});

// Store snapshots and deserialized values have no asserted primitive type.
declare const stored: Record<string, unknown>;
expect(stored.round).toBeNumber();
expect(stored.message).toBeString();
expect(stored.closed).toBeFalse();
expect(stored.reopened).not.toBeFalse();
await expect(Promise.resolve(stored.round)).resolves.toBeNumber();
// @ts-expect-error primitive matchers take no expected value
expect(stored.message).toBeString("hello");
// @ts-expect-error the async variant has the same argument list
await expect(Promise.resolve(stored.closed)).resolves.toBeFalse(false);

// Only register process-group checks on platforms that support them.
declare const windows: boolean;
it.skipIf(windows)("cleans up on shutdown", async () => {}, 15_000);
describe.skipIf(windows)("signals", () => {
  test.skipIf(windows).each(["SIGTERM", "SIGINT"])("handles %s", (signal) => {
    signal.toLowerCase();
  });
});
// @ts-expect-error callers must supply a boolean
it.skipIf("win32");
// @ts-expect-error a condition does not make the test body optional
it.skipIf(windows)("missing body");

// The web project selects ES2020 plus DOM libraries.
const lastRead: string | undefined = read.mock.calls.at(-1)?.[0];
const lastChar: string | undefined = lastRead?.at(-1);
