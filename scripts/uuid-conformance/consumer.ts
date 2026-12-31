import { v4 as uuidv4 } from "vuuid/v4";
const create = <T extends { id?: string }>(row: T) => ({
  ...row,
  id: row.id || uuidv4(),
});
const key: string = create({ id: "", title: "Practice" }).id;
const buffer: Uint8Array = uuidv4(undefined, new Uint8Array(20), 2);
void [key, buffer];
// @ts-expect-error browser entry has no server name hashing
import { v5 } from "vuuid/v4";
// @ts-expect-error the output must be a byte buffer
uuidv4(undefined, new Uint16Array(16));
