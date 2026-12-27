import api from "./index.cjs";
export const {
  open,
  openPromise,
  fromBuffer,
  fromBufferPromise,
  fromFd,
  fromFdPromise,
  ZipFile,
  Entry,
  validateFileName,
  parseExtraFields,
} = api;
export default api;
