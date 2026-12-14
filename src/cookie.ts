export function cookieValue(req: Pick<Request, "headers">, name: string): string {
  for (const part of (req.headers.get("cookie") || "").split(";")) {
    const at = part.indexOf("=");
    if (at > -1 && part.slice(0, at).trim() === name) {
      try {
        return decodeURIComponent(part.slice(at + 1).trim());
      } catch {
        return "";
      }
    }
  }
  return "";
}
