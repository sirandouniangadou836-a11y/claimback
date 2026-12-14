import { describe, expect, test } from "bun:test";
import { readJsonBody } from "../src/request-body";

const endpoint = "https://claimback.example.test/api/test";

describe("readJsonBody", () => {
  test("parses a valid JSON object", async () => {
    const req = new Request(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "CLAIMBACK", rows: 3 }),
    });

    await expect(readJsonBody(req)).resolves.toEqual({ name: "CLAIMBACK", rows: 3 });
  });

  test("returns an empty object when the request has no body", async () => {
    await expect(readJsonBody(new Request(endpoint))).resolves.toEqual({});
  });

  test("rejects malformed JSON with HTTP status 400", async () => {
    const req = new Request(endpoint, { method: "POST", body: "{" });

    await expect(readJsonBody(req)).rejects.toMatchObject({ status: 400 });
  });

  test("rejects a declared content length above the limit before reading", async () => {
    const req = new Request(endpoint, {
      method: "POST",
      headers: { "content-length": "2048" },
      body: "{}",
    });

    await expect(readJsonBody(req, 1024)).rejects.toMatchObject({ status: 413 });
  });

  test("rejects a streamed body that exceeds the limit even when its declared length does not", async () => {
    const req = new Request(endpoint, {
      method: "POST",
      headers: { "content-length": "1" },
      body: JSON.stringify({ payload: "this payload is larger than the configured limit" }),
    });

    await expect(readJsonBody(req, 16)).rejects.toMatchObject({ status: 413 });
  });

  test("accepts a payload whose byte length is exactly the configured limit", async () => {
    const payload = JSON.stringify({ ok: true });
    const req = new Request(endpoint, { method: "POST", body: payload });

    await expect(readJsonBody(req, new TextEncoder().encode(payload).byteLength)).resolves.toEqual({ ok: true });
  });
});
