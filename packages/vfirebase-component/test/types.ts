import {
  Component,
  ComponentContainer,
  ComponentType,
  InstantiationMode,
  type Provider,
  type InstanceFactory,
} from "vfirebase-component";
declare module "vfirebase-component" {
  interface NameServiceMapping {
    fixture: { id: string };
    settings: { enabled: boolean };
  }
}
const registry = new ComponentContainer("test");
const factory: InstanceFactory<"fixture"> = (_, opts) => ({
  id: opts.instanceIdentifier ?? "main",
});
registry.addComponent(
  new Component("fixture", factory, ComponentType.PUBLIC)
    .setInstantiationMode(InstantiationMode.LAZY)
    .setMultipleInstances(true)
    .setInstanceCreatedCallback((_box, _key, value) => value.id.toUpperCase()),
);
const provider: Provider<"fixture"> = registry.getProvider("fixture");
provider.getImmediate().id.toUpperCase();
provider.get("a").then((value) => value.id);
provider.onInit((value, id) => [id, value.id]);
// @ts-expect-error optional reads can return null
provider.getImmediate({ optional: true }).id;
// @ts-expect-error the service name determines the type
const wrong: Provider<"settings"> = provider;
