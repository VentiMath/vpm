declare class MobileDetect {
  constructor(userAgent: string);
  /** Truthy mobile category or null. Device-model strings are not stable identifiers. */
  mobile(): string | null;
}
export = MobileDetect;
