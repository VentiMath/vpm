import {
  App,
  type AppPlugin,
  type AppLaunchUrl,
  type URLOpenListener,
} from "vcapacitor-app";
const plugin: AppPlugin = App;
const navigate: URLOpenListener = ({ url }) => {
  const value: string = url;
  void value;
};
async function install() {
  const subscription = await plugin.addListener("appUrlOpen", navigate);
  const launch: AppLaunchUrl | undefined = await App.getLaunchUrl();
  if (launch?.url) navigate(launch);
  await subscription.remove();
}
void install;
App.addListener("appStateChange", ({ isActive }) => {
  const active: boolean = isActive;
  void active;
});
App.addListener("edgeGesture", (event) => {
  void event.phase;
});
// @ts-expect-error event names are checked
App.addListener("openURL", navigate);
// @ts-expect-error the lifecycle callback has no URL
App.addListener("appStateChange", navigate);
// @ts-expect-error a launch can lack a URL
App.getLaunchUrl().then((launch) => launch.url);
