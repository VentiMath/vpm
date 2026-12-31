"use strict";
// Use the development adapter's verb counts with synthetic paths. Absolute
// addresses let the same request run outside a browser on both runtimes.
const origin = "http://localhost:3210";
function register(api, router) {
  const handlers = [],
    probes = [];
  for (const [verb, count] of [
    ["get", 55],
    ["post", 13],
    ["put", 18],
    ["delete", 14],
  ]) {
    const method = verb.toUpperCase();
    for (let i = 0; i < count; i++) {
      const base = origin + "/api/mock/resources-" + i + "/";
      handlers.push(
        api.http[verb](base + ":id", ({ params, request }) =>
          api.HttpResponse.json({
            id: params.id,
            method: request.method,
            index: i,
          }),
        ),
      );
      probes.push({
        url: base + "a%2Fb?page=2",
        method,
        index: i,
        sample: i === 0 || i === Math.floor(count / 2) || i === count - 1,
      });
    }
  }
  const resolve = router
    ? router(handlers)
    : (request) => api.getResponse(handlers, request);
  async function check({ url, method, index }) {
    const response = await resolve(new Request(url, { method }), "comparison");
    if (response?.status !== 200) return false;
    const data = await response.json();
    return data.index === index && data.method === method && data.id === "a/b";
  }
  return { probes, check };
}
module.exports = { register };
