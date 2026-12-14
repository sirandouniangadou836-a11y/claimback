import { describe, expect, test } from "bun:test";
import { cookieValue } from "../src/cookie";

function request(cookie?: string): Request {
  return new Request("https://claimback.example.test/", {
    headers: cookie === undefined ? {} : { cookie },
  });
}

describe("cookieValue", () => {
  test("returns the requested cookie among other cookies", () => {
    expect(cookieValue(request("theme=dark; cb_session=abc123; locale=fr"), "cb_session")).toBe("abc123");
  });

  test("decodes percent-encoded cookie values", () => {
    expect(cookieValue(request("cb_session=token%2Bwith%3Dequals"), "cb_session")).toBe("token+with=equals");
  });

  test("returns an empty string when the cookie is absent", () => {
    expect(cookieValue(request("theme=dark"), "cb_session")).toBe("");
  });

  test("does not throw when a cookie contains malformed percent encoding", () => {
    expect(cookieValue(request("cb_session=%E0%A4%A"), "cb_session")).toBe("");
  });

  test("trims cookie names and values", () => {
    expect(cookieValue(request(" theme = dark ; cb_session =  token  "), "cb_session")).toBe("token");
  });
});
