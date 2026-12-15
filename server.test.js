import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
test("匿名投稿、跨瀏覽器票數、撤票、下架與還原", async (t) => {
  const dir = mkdtempSync(tmpdir() + "/most-");
  const env = {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: "0",
    BASE_PATH: "",
    DB_PATH: dir + "/test.db",
  };
  const child = spawn(process.execPath, ["server.js"], { env });
  t.after(() => {
    child.kill();
    rmSync(dir, { recursive: true });
  });
  const [msg] = await once(child.stdout, "data");
  const url = "http://127.0.0.1:" + String(msg).match(/port: (\d+)/)[1];
  const init = await fetch(url + "/words");
  const cookie = init.headers.get("set-cookie").split(";")[0];
  const presence = async (key) =>
    (await (await fetch(url + "/online", { headers: { cookie: key } })).json())
      .count;
  assert.equal(await presence(cookie), 1);
  assert.equal(await presence(cookie), 1);
  assert.equal(await presence(""), 2);
  assert.equal(await presence(cookie), 2);
  const list = async () =>
    (await (await fetch(url + "/words", { headers: { cookie } })).json()).words;
  const post = async (path, data, key = cookie) =>
    (
      await fetch(url + path, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: key },
        body: JSON.stringify(data),
      })
    ).status;
  assert.deepEqual(await list(), []);
  assert.equal(await post("/words", { cat: 1, word: " ", reason: "" }), 400);
  assert.equal(
    await post("/words", { cat: 6, label: "想念", word: "週末", reason: "" }),
    200,
  );
  for (const key of [cookie, cookie, ""])
    assert.equal(await post("/vote", { id: 1, like: true }, key), 200);
  assert.equal((await list())[0].total, 2);
  await post("/vote", { id: 1, like: false });
  assert.equal((await list())[0].mine, false);
  const manage = (action) =>
    execFileSync(process.execPath, ["manage.js", action, "1"], { env });
  manage("hide");
  assert.deepEqual(await list(), []);
  manage("restore");
  assert.equal((await list())[0].total, 1);
});
