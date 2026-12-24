import api, {
  SyncMessagePort,
  TimeoutException,
  type ReceiveMessageOptions,
} from "vsync-message-port";
const channel = SyncMessagePort.createChannel();
const opts: ReceiveMessageOptions = { timeout: 0 };
const a = new api.SyncMessagePort(channel.port1);
try {
  a.receiveMessage(opts);
} catch (err) {
  if (!(err instanceof TimeoutException)) throw err;
}
a.close();
