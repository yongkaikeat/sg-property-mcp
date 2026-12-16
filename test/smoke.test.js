import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("lists 3 tools and asks for a key when none is set", async (t) => {
  const env = { ...process.env };
  delete env.RAPIDAPI_KEY;
  const client = new Client({ name: "test", version: "0" });
  await client.connect(new StdioClientTransport({ command: "node", args: ["dist/index.js"], env }));
  t.after(() => client.close()); // also when a check fails, or the test never ends
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["amenities", "comparable_sales", "search_transactions"]);
  const comparable = tools.find((t) => t.name === "comparable_sales");
  assert.equal(comparable.inputSchema.properties.include_new_sales.type, "boolean");
  assert.ok(!comparable.inputSchema.required.includes("include_new_sales"));
  const res = await client.callTool({ name: "amenities", arguments: { postal_code: "560314" } });
  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /RAPIDAPI_KEY/);
  const bad = await client.callTool({ name: "amenities", arguments: { postal_code: "123" } });
  assert.equal(bad.isError, true);
});
