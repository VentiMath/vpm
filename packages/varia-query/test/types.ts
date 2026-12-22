import { roles, roleElements, elementRoles, type ARIARole } from "varia-query";
const names: ARIARole[] = roles.keys();
const match: ARIARole | undefined = elementRoles.get({ name: "button" })?.[0];
const value: string | null | undefined =
  roles.get("switch")?.props["aria-checked"];
const elements = roleElements.get("heading");
// @ts-expect-error roles are explicit strings
const unrecognized: ARIARole = "submit";
// @ts-expect-error shared associations are read-only
elements?.push({ name: "button" });
// @ts-expect-error missing tag name
elementRoles.has({ attributes: [] });
