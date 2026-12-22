import { type ARIARole, roleElements, elementRoles, roles } from "varia-query";
for (const [role, elements] of roleElements) {
  const known: ARIARole = role;
  const name: string = elements[0].name;
  const implicit: ARIARole | undefined = elementRoles.get(elements[0])?.[0];
}
roles.forEach((value, key) => {
  const checked = value.props["aria-checked"];
});
