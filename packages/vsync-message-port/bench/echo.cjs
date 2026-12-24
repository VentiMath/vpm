"use strict";
const { workerData } = require("node:worker_threads");
const { SyncMessagePort } = require(workerData.implementation);
const port = new SyncMessagePort(workerData.port);
port.on("message", (frame) => port.postMessage(frame, [frame.data.buffer]));
