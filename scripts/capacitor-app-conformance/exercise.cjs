"use strict";
module.exports = async function exercise(App, host, os) {
  const events = [];
  if (os === "web") {
    const state = await App.getState(),
      language = await App.getAppLanguage(),
      launch = await App.getLaunchUrl();
    const codes = [];
    for (const name of [
      "getInfo",
      "exitApp",
      "minimizeApp",
      "toggleBackButtonHandler",
    ]) {
      try {
        await App[name]({ enabled: true });
        codes.push(null);
      } catch (err) {
        codes.push(err.code);
      }
    }
    const handles = [];
    for (const event of ["appStateChange", "pause", "resume", "appUrlOpen"])
      handles.push(
        await App.addListener(event, (...args) =>
          events.push([event, ...args]),
        ),
      );
    const visibility = (hidden) => {
      Object.defineProperties(document, {
        hidden: { value: hidden, configurable: true },
        visibilityState: {
          value: hidden ? "hidden" : "visible",
          configurable: true,
        },
      });
      document.dispatchEvent(new Event("visibilitychange"));
    };
    visibility(true);
    const background = await App.getState();
    visibility(true);
    await handles[1].remove();
    visibility(false);
    await App.removeAllListeners();
    visibility(true);
    return { state, language, launch, codes, background, events };
  }
  const { shell } = host;
  const first = { url: "https://example.test/start?x=a%2Fb#section" };
  const second = {
    url: "https://external.test/unchanged",
    ...(os === "ios"
      ? { iosOpenInPlace: false, iosSourceApplication: "example" }
      : {}),
  };
  const send = (data) => host.emit("App", "appUrlOpen", data);
  const invoke = shell.nativePromise;
  let reads = 0;
  shell.nativePromise = async (...args) => {
    const reply = await invoke(...args);
    if (args[1] !== "getLaunchUrl") return reply;
    if (++reads === 1) {
      send(first);
      return first;
    }
    if (reads === 2) return undefined;
    throw Object.assign(new Error("bridge unavailable"), {
      code: "UNAVAILABLE",
    });
  };
  const handle = await App.addListener("appUrlOpen", (info) =>
    events.push(info),
  );
  const launch = await App.getLaunchUrl();
  send(second);
  await handle.remove();
  send(first);
  const empty = await App.getLaunchUrl();
  let code;
  try {
    await App.getLaunchUrl();
  } catch (error) {
    code = error.code;
  }
  return {
    launch,
    events,
    empty: empty === undefined,
    code,
    calls: host.calls,
    outstanding: host.handlers.size,
  };
};
