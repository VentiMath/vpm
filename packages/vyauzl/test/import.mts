import zip, { openPromise } from "vyauzl";
const archive = await openPromise("sample.ipa");
for await (const entry of archive.eachEntry()) {
  if (!zip.validateFileName(entry.fileName))
    await archive.openReadStreamPromise(entry);
}
