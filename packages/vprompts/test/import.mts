import ask, { prompt, inject, type Question } from "vprompts";
const question: Question<"name"> = {
  type: "text",
  name: "name",
  message: "Name",
};
inject(["Demo"]);
const run: typeof ask = prompt;
run(question).then((answers) => answers.name);
