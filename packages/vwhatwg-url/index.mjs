import api from "./index.cjs";
export const {
  URL,
  URLSearchParams,
  parseURL,
  basicURLParse,
  serializeURL,
  serializeURLOrigin,
  serializeHost,
  serializePath,
  serializeInteger,
  hasAnOpaquePath,
  cannotHaveAUsernamePasswordPort,
  setTheUsername,
  setThePassword,
  percentDecodeBytes,
  percentDecodeString,
} = api;
