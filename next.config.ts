import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Baseline security headers. No Content-Security-Policy yet: it has to be
// tuned against the ElevenLabs voice SDK, Cal.com booking and inline theme
// script, and is left for the full security audit. Microphone stays allowed
// for our own origin because the voice agent needs it.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Dev-only indicator defaults to bottom-left, which overlaps the
  // ElevenLabs widget there on the Farsi site (it tracks the logical
  // trailing corner). No effect on production builds.
  devIndicators: {
    position: "top-left",
  },
};

export default withNextIntl(nextConfig);
