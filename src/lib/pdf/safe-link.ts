export function normalizeSafePdfLink(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Enter a valid web address beginning with https:// or http://.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("PDF links can only open http or https web addresses.");
  }
  return url.toString();
}
