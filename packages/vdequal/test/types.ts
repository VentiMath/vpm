import { dequal } from "vdequal";
import { dequal as lite } from "vdequal/lite";
const concept = {
  name: "input",
  attributes: [{ name: "type", value: "checkbox" }],
};
const same: boolean = lite(concept, { ...concept });
const nested: boolean = dequal(
  new Map([[concept, 1]]),
  new Map([[concept, 2]]),
);
// @ts-expect-error Both arguments are required
lite(concept);
// @ts-expect-error A comparison returns a boolean
const label: string = dequal("a", "a");
