import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("lists 3 tools and asks for a key when none is set", async () => {
  const env = { ...process.env };
  delete env.RAPIDAPI_KEY;
  const client = new Client({ name: "test", version: "0" });
  await client.connect(new StdioClientTransport({ command: "node", args: ["dist/index.js"], env }));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["amenities", "comparable_sales", "search_transactions"]);
  const res = await client.callTool({ name: "amenities", arguments: { postal_code: "560314" } });
  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /RAPIDAPI_KEY/);
  const bad = await client.callTool({ name: "amenities", arguments: { postal_code: "123" } });
  assert.equal(bad.isError, true);
  await client.close();
});
