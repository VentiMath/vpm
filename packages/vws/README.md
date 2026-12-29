# vws

A client for the WebSocket interface jsdom 27.4.0 uses. VentiMath's frontend tests load the constructor through jsdom. The app lockfile contains ws 8.19.0. Comparisons use ws 8.23.4.

```js
import WebSocket from 'vws'
const socket = new WebSocket('ws://127.0.0.1:8080', ['notes'])
socket.on('error', console.error)
socket.once('open', () => socket.send('ready'))
socket.on('message', (bytes, binary) => {
  console.log(binary ? bytes.byteLength : bytes.toString())
  socket.close(1000)
})
```

The client supports HTTP and HTTPS upgrades, subprotocols, the header and cookie exchange needed by jsdom, text and binary frames, incoming fragments, ping and pong, send callbacks and the close handshake. The default inbound message limit is 100 MiB. Fragment assembly accepts up to 16,384 nonempty pieces. The default handshake timeout is 30 seconds.

Scope excludes hosting a server, redirects, compression, outbound fragmentation, streaming, proxy agents and the browser EventTarget interface. The [loopback checks](../../scripts/testing-library-conformance/ws-contract.cjs) use synthetic messages, a Node server and local TLS, independently of application traffic.

[Measurements](bench/results) · [Provenance](PROVENANCE.json)
