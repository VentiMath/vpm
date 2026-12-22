import api = require("vopen-draft-until");
async function use() {
  const { data } = await api.until(async () => 3);
  data?.toFixed();
  const r = await api.until<string, Error>(() => "ok");
  r.error?.message;
}
