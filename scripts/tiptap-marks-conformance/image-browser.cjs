"use strict";
const { browser, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
const program = `
import {Node as EditorNode} from "@tiptap/core"
// The app supplies a React upload view. Model its document boundary here
// without networking, file selection, or the simulated progress timer.
const upload = EditorNode.create({
 name:"imageUpload",group:"block",atom:true,draggable:true,
 renderHTML:()=>["div",{"data-type":"image-upload"}],
 parseHTML:()=>[{tag:'div[data-type="image-upload"]'}]
})
window.start=(options={},content="<p></p>")=>{
 window.editor?.destroy()
 window.editor = new Editor({element:document.querySelector('main'),extensions:[kit,upload,Subject.configure(options)],content})
}
window.finish=(file)=>{
 const pos = editor.state.doc.child(0).nodeSize
 const label=file.replace(/\\.[^/.]+$/, "") || "unknown"
 return editor.chain().focus().deleteRange({from:pos,to:pos+1}).insertContentAt(pos,[{
 type:"image",attrs:{src:"/images/placeholder-image.png",alt:label,title:label}
 }]).run()
}
start({},'<p>before</p><div data-type="image-upload"></div><p>after</p>')
`;
async function observe(page, tier, candidate) {
  const rows = [];
  const capture = async (tag) => {
    const result = await page.evaluate(() => ({
      html: editor.getHTML(),
      json: editor.getJSON(),
      images: [...editor.view.dom.querySelectorAll("img")].map((img) => [
        img.getAttribute("src"),
        img.alt,
        img.title,
        img.draggable,
      ]),
    }));
    rows.push([tag, result]);
    return result;
  };
  const initial = await capture("upload slot");
  assert.equal(initial.json.content[1].type, "imageUpload");
  const title = 'π < 4 & "five".v2';
  assert.ok(await page.evaluate((name) => finish(name), title + ".png"));
  const saved = await capture("complete");
  assert.deepEqual(saved.images, [
    ["/images/placeholder-image.png", title, title, true],
  ]);
  assert.equal(saved.json.content[1].type, "image");
  for (const i of [0, 2])
    assert.deepEqual(saved.json.content[i], initial.json.content[i]);
  assert.ok(await page.evaluate(() => editor.commands.undo()));
  assert.deepEqual((await capture("undo")).json, initial.json);
  assert.ok(await page.evaluate(() => editor.commands.redo()));
  assert.deepEqual((await capture("redo")).json, saved.json);
  for (const format of ["html", "json"]) {
    await page.evaluate(
      (value) => editor.commands.setContent(value),
      saved[format],
    );
    assert.deepEqual((await capture("reload " + format)).json, saved.json);
  }
  await page.evaluate(() =>
    start(
      {},
      '<img src="/photo.png" width="80" height="50" alt="photo"><p>text</p>',
    ),
  );
  const sized = await capture("dimensions");
  assert.equal("width" in sized.json.content[0].attrs, tier === "current");
  await page.evaluate(() => {
    start();
    const data = new DataTransfer();
    data.setData(
      "text/html",
      '<p>before</p><img alt="figure" src="/file.png"><p>after</p>',
    );
    editor.view.dom.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  assert.equal((await capture("paste")).images[0][1], "figure");
  for (const allowBase64 of [false, true]) {
    await page.evaluate(
      (flag) =>
        start(
          { allowBase64: flag },
          '<img src="data:image/png;base64,AA==" alt="data"><img alt="missing"><p>text</p>',
        ),
      allowBase64,
    );
    assert.equal(
      (await capture("import " + allowBase64)).images.length,
      Number(allowBase64),
    );
  }
  // Intentional difference. A mixed-case scheme should obey the same opt-in.
  const mixed = await page.evaluate(() => {
    start({}, '<img src="  DaTa:image/png;base64,AA==" alt="data"><p>text</p>');
    return editor.view.dom.querySelectorAll("img").length;
  });
  assert.equal(mixed, candidate ? 0 : 1);
  await page.evaluate(() => {
    start();
    editor.commands.setImage({ src: "/a.png", title: "A", alt: "graph" });
  });
  assert.equal((await capture("command")).images[0][1], "graph");
  await page.evaluate(() => start());
  await page.locator(".ProseMirror").focus();
  await page.keyboard.type('![diagram](/test.png "graph")');
  const typed = await capture("shortcut");
  assert.deepEqual(typed.images[0].slice(0, 3), [
    "/test.png",
    "diagram",
    "graph",
  ]);
  await page.evaluate(() =>
    start(
      { inline: true, HTMLAttributes: { class: "figure", loading: "lazy" } },
      '<p>a<img src="/small.png" alt="">b</p>',
    ),
  );
  assert.equal(
    (await capture("inline")).json.content[0].content[1].type,
    "image",
  );
  return rows;
}
browser("image", program, observe).catch(fail);
