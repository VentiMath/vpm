/** SDKs add the services they register through declaration merging. */
export interface NameServiceMapping {}
export type Name = keyof NameServiceMapping;
export const enum ComponentType {
  PUBLIC = "PUBLIC",
  PRIVATE = "PRIVATE",
  VERSION = "VERSION",
}
export const enum InstantiationMode {
  LAZY = "LAZY",
  EAGER = "EAGER",
  EXPLICIT = "EXPLICIT",
}
export interface InstanceFactoryOptions {
  instanceIdentifier?: string;
  options?: Record<string, unknown>;
}
export type InstanceFactory<K extends Name> = (
  registry: ComponentContainer,
  settings: InstanceFactoryOptions,
) => NameServiceMapping[K];
type Created<K extends Name> = (
  registry: ComponentContainer,
  key: string,
  value: NameServiceMapping[K],
) => void;
export class Component<K extends Name = Name> {
  readonly name: K;
  readonly instanceFactory: InstanceFactory<K>;
  readonly type: ComponentType;
  multipleInstances: boolean;
  serviceProps: Record<string, unknown>;
  instantiationMode: InstantiationMode;
  onInstanceCreated: Created<K> | null;
  constructor(name: K, factory: InstanceFactory<K>, type: ComponentType);
  setMultipleInstances(enabled: boolean): this;
  setServiceProps(props: Record<string, unknown>): this;
  setInstantiationMode(mode: InstantiationMode): this;
  setInstanceCreatedCallback(callback: Created<K>): this;
}
export class ComponentContainer {
  readonly name: string;
  constructor(name: string);
  getProvider<K extends Name>(key: K): Provider<K>;
  getProviders(): Provider<Name>[];
  addComponent<K extends Name>(entry: Component<K>): void;
  addOrOverwriteComponent<K extends Name>(entry: Component<K>): void;
}
export class Provider<K extends Name> {
  readonly name: K;
  constructor(name: K, container: ComponentContainer);
  getComponent(): Component<K> | null;
  setComponent(entry: Component<K>): void;
  isComponentSet(): boolean;
  get(id?: string): Promise<NameServiceMapping[K]>;
  getImmediate(options?: {
    identifier?: string;
    optional?: false;
  }): NameServiceMapping[K];
  getImmediate(options: {
    identifier?: string;
    optional: boolean;
  }): NameServiceMapping[K] | null;
  getOptions(id?: string): Record<string, unknown>;
  initialize(settings?: InstanceFactoryOptions): NameServiceMapping[K];
  isInitialized(id?: string): boolean;
  clearInstance(id?: string): void;
  onInit(
    callback: (value: NameServiceMapping[K], id: string) => void,
    identifier?: string,
  ): () => void;
  delete(): Promise<void>;
}
