/** Copy one level of configuration data. Nested objects retain identity. */
declare function shallowClone<T>(value: T): T;
export = shallowClone;
