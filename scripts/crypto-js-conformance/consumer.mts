import api, {
  SHA256,
  HmacSHA256,
  WordArray,
  enc,
  type Message,
} from "vcrypto-js";
import hash from "vcrypto-js/sha256";
import hmac from "vcrypto-js/hmac-sha256";
import Base64 from "vcrypto-js/enc-base64";
import Utf8 from "vcrypto-js/enc-utf8";
const input: Message = Utf8.parse("α math");
const output: string = Base64.stringify(hmac(input, "key"));
const version: string = hash(
  JSON.stringify(["problem-a", "problem-b"]),
).toString();
const array: WordArray = SHA256(new Uint8Array([1, 2, 3]));
array.clone().concat(enc.Hex.parse("ab"));
void [output, version, HmacSHA256(input, "key"), api.lib.WordArray.create([1])];
// @ts-expect-error hashes require data
SHA256();
// @ts-expect-error unsupported cipher is not advertised
api.AES;

// The mock caller can use explicit types from its installed dependency.
function encode(data: WordArray): string {
  return Base64.stringify(data)
    .replace(/=+$/, "")
    .replaceAll("+", "-")
    .replaceAll("/", "_");
}
const body = encode(Utf8.parse(JSON.stringify({ id: "fixture" })));
const signature: string = encode(hmac(body, "fixture-key"));
const clone: WordArray = new api.WordArray().concat(signature);
// @ts-expect-error raw text must be encoded first
encode("not bytes");
// @ts-expect-error no implicit ambient namespace
type Legacy = CryptoJS.lib.WordArray;
