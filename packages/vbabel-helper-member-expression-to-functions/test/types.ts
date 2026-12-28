import api = require("vbabel-helper-member-expression-to-functions");
declare const path: { traverse(visitor: object, state: object): void };
api.default(
  path,
  {},
  {
    get(member: api.MemberPath) {
      return this.memoiser.get(member.node.object) ?? member.node.object;
    },
    set(member: api.MemberPath, value: api.Node) {
      return value;
    },
  },
);
// @ts-expect-error get handler is required
api.default(path, {}, {});
