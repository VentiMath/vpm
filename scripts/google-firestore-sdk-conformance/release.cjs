'use strict';
// Each hash covers sorted [path, SHA256] pairs from its published manifest,
// including the archive's package.json. Resolve the full dependency graph.
const externalPins = {
  "vgrpc-js": "https://github.com/VentiMath/vpm/releases/download/vgrpc-js-1.14.7/vgrpc-js-1.14.7.tgz",
  "vgrpc-proto-loader": "https://github.com/VentiMath/vpm/releases/download/vgrpc-js-1.14.7/vgrpc-proto-loader-0.8.1.tgz",
  "vlodash.camelcase": "https://github.com/VentiMath/vpm/releases/download/vprotobufjs-8.8.1/vlodash.camelcase-4.3.0.tgz",
  "vlong": "https://github.com/VentiMath/vpm/releases/download/vprotobufjs-8.8.1/vlong-5.3.2.tgz",
  "vprotobufjs": "https://github.com/VentiMath/vpm/releases/download/vprotobufjs-8.8.1/vprotobufjs-8.8.1.tgz",
  "vproto3-json-serializer": "https://github.com/VentiMath/vpm/releases/download/vgrpc-js-1.14.7/vproto3-json-serializer-4.1.0.tgz",
  "vgoogle-logging-utils": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vgoogle-logging-utils-2.1.1.tgz",
  "vgaxios": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vgaxios-8.3.2.tgz",
  "vextend": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vextend-3.0.2.tgz",
  "vnode-fetch": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vnode-fetch-2.7.0.tgz",
  "viconv-lite": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/viconv-lite-0.7.3.tgz",
  "vhttps-proxy-agent": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vhttps-proxy-agent-7.0.6.tgz",
  "vagent-base": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vagent-base-9.0.0.tgz",
  "vdebug": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vdebug-4.4.3.tgz",
  "vms": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vms-2.1.3.tgz",
  "vgcp-metadata": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vgcp-metadata-9.2.3.tgz",
  "vjson-bigint": "https://github.com/VentiMath/vpm/releases/download/vgaxios-8.3.2/vjson-bigint-1.0.0.tgz",
  "vjws": "https://github.com/VentiMath/vpm/releases/download/vjsonwebtoken-9.0.3/vjws-4.0.1.tgz",
  "vjwa": "https://github.com/VentiMath/vpm/releases/download/vjsonwebtoken-9.0.3/vjwa-2.0.1.tgz"
};
const installedHashes = {
  "vgrpc-js": "d461ae5757989968696800f87cebf2b9d0b6446d62f12213a56b58441f7b8775",
  "vgrpc-proto-loader": "bc867deb325d0a37b3fa9487eb5737ba79d15565719a79045693e844505f5bf3",
  "vlodash.camelcase": "baf7d5603322c32237794d1892007f56d1a35d98f2b0fdea5370d4bc5d05390f",
  "vlong": "77e8a03212bbd1bef3edf38ce018c5d519f15e56a1cc6a8c8a8ae1202a52cfa6",
  "vprotobufjs": "d37877fcf113d53f95c3ba5406b7a64bafdac894dae46fc8c2d61ea9c8f10e27",
  "vproto3-json-serializer": "0d6eb1caf8d15051736650a353d5788722363e2009def99b1db41fef0936449c",
  "vgoogle-logging-utils": "53f9b7044d4f45e8024d8d5aa31161e6961f9bf00afe436f46e855a6a35831e8",
  "vgaxios": "cd500e4adf44739efec927aebe539619ee0d04ffa42a89dda75ea1c87aa61f0f",
  "vextend": "206e47381ef317487ae754f89036f37d4b474b757dac779d533c8900698b961a",
  "vnode-fetch": "f1886fa7f08b6acfb661156be041efb688407d7aefd97713c46faf262ce0ce21",
  "viconv-lite": "fd64b9f30d2344a847eb957e2471889961fe71c05a85aab83db8f028c44e4e77",
  "vhttps-proxy-agent": "d9e3b99033474bf2c95f6bc29ab4db6be16a67f623abcac8dc4486797b04001b",
  "vagent-base": "eeff943103430bf2c8fa51242b3c6338cf971c4bf3399e480e091affd5375370",
  "vdebug": "2cb7cab3fb3f16a498efacf52523e7f4a84609f17139a0362be80cd6544152f5",
  "vms": "316bd214ee27657f7c7f13ea3ea17bf3c1c0384ca0f2305932ce926836c5b689",
  "vgcp-metadata": "1a59c9d23d9cf3174f420cd5513ea78fd99cdda57b5bb61ede292535065e0bbb",
  "vjson-bigint": "6568527d1f28585b6ad5ab941714247909a499fafa9c64d291decdec58b39e91",
  "vjws": "50705145758fc1280aba8e3bb46374a6a3f2ed848fd8678cc7d55e4f8b6080b5",
  "vjwa": "c6525bfe6fa86fdd49247f3dfae69c90e3446b1a7664ecbb84f711566a651a20"
};
module.exports = {
  fixture:'google-firestore-sdk',
  names:['vgoogle-gax','vgoogle-auth-library','vopentelemetry-api'],
  direct:[],
  overrides:{'google-gax':'vgoogle-gax','google-auth-library':'vgoogle-auth-library','@opentelemetry/api':'vopentelemetry-api'},
  existingOverrides:{protobufjs:externalPins.vprotobufjs, gaxios:externalPins.vgaxios},
  externalPins, installedHashes,
  host:{
    '@google-cloud/firestore':'9.4.0','@google-cloud/firestore-api':'0.2.0',
    '@google-cloud/storage':'8.4.0','firebase-functions':'7.4.0','firebase-admin':'14.5.0'
  }
};
