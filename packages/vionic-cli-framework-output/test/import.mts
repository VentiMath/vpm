import api, { TTYOutputStrategy, Task } from "vionic-cli-framework-output";
const output = new TTYOutputStrategy();
const task: Task = output.createTaskChain().next("build");
api.createDefaultLogger({ output }).warn(task.msg);
task.succeed();
