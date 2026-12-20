import {
  Capacitor,
  registerPlugin,
  WebPlugin,
  type PluginListenerHandle,
  type Plugin,
  type PluginImplementations,
} from "vcapacitor-core";
type SignIn = {
  signIn(): Promise<{ idToken: string }>;
  signOut(): Promise<void>;
};
const auth = registerPlugin<SignIn>("GoogleAuth");
const token: Promise<string> = auth.signIn().then((data) => data.idToken);
const push = Capacitor.registerPlugin<{
  register(): Promise<{ token?: string }>;
}>("Push");
const notifications = registerPlugin<{
  addListener(
    event: "tap",
    callback: (data: { route: string }) => void,
  ): Promise<PluginListenerHandle>;
}>("Push");
if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios") {
  void push.register();
  void notifications
    .addListener("tap", (data) => data.route)
    .then((h) => h.remove());
}
// @ts-expect-error plugin methods are typed at the call site
auth.register();
// @ts-expect-error require an event name from the plugin declaration
notifications.addListener("oops", () => {});
class Browser extends WebPlugin {
  constructor() {
    super();
    this.registerWindowListener("focus", "resume");
  }
  signal() {
    if (!this.hasListeners("resume")) throw this.unavailable();
    this.notifyListeners("resume", {});
  }
}
const loaders: PluginImplementations = { web: async () => new Browser() };
const web: Plugin = registerPlugin<Browser>("Browser", loaders);
