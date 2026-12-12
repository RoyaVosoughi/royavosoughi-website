import "server-only";

import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

import * as cheerio from "cheerio";

import { ingestSource, type IngestResult } from "./ingest";
import type { Locale } from "./types";

export interface FileIngestInput {
  sourceKey: string;
  locale: Locale;
  tags?: string[];
  buffer: Buffer;
}

export async function ingestPdf(input: FileIngestInput): Promise<IngestResult> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: input.buffer });
  try {
    const result = await parser.getText();
    return ingestSource({
      sourceType: "pdf",
      sourceKey: input.sourceKey,
      locale: input.locale,
      tags: input.tags,
      sections: [{ body: result.text }],
    });
  } finally {
    await parser.destroy();
  }
}

export async function ingestDocx(input: FileIngestInput): Promise<IngestResult> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer: input.buffer });
  return ingestSource({
    sourceType: "docx",
    sourceKey: input.sourceKey,
    locale: input.locale,
    tags: input.tags,
    sections: [{ body: result.value }],
  });
}

export interface UrlIngestInput {
  sourceKey: string;
  locale: Locale;
  tags?: string[];
  url: string;
}

const privateRanges = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) {
  privateRanges.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [["::", 127], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]] as const) {
  privateRanges.addSubnet(network, prefix, "ipv6");
}

async function assertPublicUrl(url: URL): Promise<void> {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("fetch_blocked: not a web address");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  for (const { address } of addresses) {
    if (privateRanges.check(address, isIP(address) === 6 ? "ipv6" : "ipv4")) {
      throw new Error("fetch_blocked: private address");
    }
  }
}

/** fetch for an address typed by a user: checks each redirect and gives up after 15 seconds. */
async function fetchPublic(address: string): Promise<Response> {
  const signal = AbortSignal.timeout(15_000);
  let url = new URL(address);
  for (let hop = 0; hop < 5; hop += 1) {
    await assertPublicUrl(url);
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; RoyaBot/1.0)" },
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");
    if (response.status < 300 || response.status >= 400 || !location) return response;
    url = new URL(location, url);
  }
  throw new Error("fetch_failed: too many redirects");
}

/** Strips script/style/nav/footer/header and collapses whitespace — good enough text extraction for a knowledge-base article, not a general-purpose readability parser. */
export async function ingestUrl(input: UrlIngestInput): Promise<IngestResult> {
  const response = await fetchPublic(input.url);
  if (!response.ok) throw new Error(`fetch_failed: ${response.status}`);
  const html = await response.text();

  const $ = cheerio.load(html);
  $("script, style, nav, footer, header, noscript, svg").remove();
  const title = $("title").first().text().trim();
  const bodyText = $("body").text().replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

  return ingestSource({
    sourceType: "url",
    sourceKey: input.sourceKey,
    locale: input.locale,
    tags: input.tags,
    sourceUrl: input.url,
    sections: [{ heading: title || undefined, body: bodyText }],
  });
}
