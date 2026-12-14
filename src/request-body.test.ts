import { describe, expect, it } from "bun:test";
import { readJsonBody } from "./request-body";

function request(body: string, headers: Record<string, string> = {}) {
  return new Request("https://claimback.test/api/test", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body
  });
}

describe("readJsonBody", () => {
  it("parses a valid JSON request", async () => {
    expect(await readJsonBody(request('{"ok":true,"count":3}'))).toEqual({ ok: true, count: 3 });
  });

  it("returns an empty object for an empty body", async () => {
    expect(await readJsonBody(request(""))).toEqual({});
  });

  it("rejects a declared body larger than the limit before reading", async () => {
    const req = request("{}", { "content-length": "100" });
    await expect(readJsonBody(req, 10)).rejects.toMatchObject({ status: 413 });
  });

  it("rejects a streamed body that exceeds the limit", async () => {
    const req = new Request("https://claimback.test/api/test", {
      method: "POST",
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"payload":"too long"}'));
          controller.close();
        }
      })
    });
    await expect(readJsonBody(req, 8)).rejects.toMatchObject({ status: 413 });
  });

  it("rejects malformed JSON", async () => {
    await expect(readJsonBody(request("{bad json"))).rejects.toThrow("Invalid JSON request.");
  });

  it("accepts a payload whose byte length is exactly the configured limit", async () => {
    const payload = JSON.stringify({ ok: true });
    const req = request(payload);
    expect(await readJsonBody(req, new TextEncoder().encode(payload).byteLength)).toEqual({ ok: true });
  });
});
