import api, { fileSync, type Options } from "vtmp";
const file = fileSync({ detachDescriptor: true });
file.fd.toFixed();
file.removeCallback();
const create = (options: Options) =>
  api.file(options, (e, name, fd) => fd?.toFixed());
