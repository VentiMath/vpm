export interface ColorSupport {
  level: 1 | 2 | 3;
  hasBasic: true;
  has256: boolean;
  has16m: boolean;
}
export type Capability = ColorSupport | false;
export function supportsColor(
  stream?: { isTTY?: boolean } | null,
  options?: { sniffFlags?: boolean },
): Capability;
export const stdout: Capability;
export const stderr: Capability;
