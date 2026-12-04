import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import createNextIntlPlugin from "next-intl/plugin";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cafeSignupPreviewEnabled, cafeSignupPreviewSlug } from "./src/lib/cafe-signup-preview";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const DEFAULT_BACKEND_URL = "https://cafe-finder-be.onrender.com/api";
const API_URL = process.env.API_URL ?? DEFAULT_BACKEND_URL;
if (
  cafeSignupPreviewEnabled &&
  !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/api$/.test(API_URL) &&
  !(API_URL === DEFAULT_BACKEND_URL && cafeSignupPreviewSlug !== "hem-nang-demo")
) {
  throw new Error("Use the loopback fixture or select a live cafe for the Cafe Maps signup preview.");
}
const PROJECT_ROOT = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  ...(cafeSignupPreviewEnabled && { devIndicators: false }),
  outputFileTracingRoot: PROJECT_ROOT,
  // Google requires canonical links in the HTML head. Preserve Next.js defaults.
  htmlLimitedBots: new RegExp(`Googlebot|${HTML_LIMITED_BOT_UA_RE.source}`, HTML_LIMITED_BOT_UA_RE.flags),
  experimental: {
    proxyClientMaxBodySize: "42mb",
  },
  async redirects() {
    return [
      {
        source: "/client",
        destination: "/vi/profile",
        permanent: false,
      },
      {
        source: "/:locale/client",
        destination: "/:locale/profile",
        permanent: false,
      },
      {
        source: "/:locale(vi|en)/search",
        destination: "/:locale",
        permanent: true,
      },
      {
        source: "/search",
        destination: "/vi",
        permanent: true,
      },
      {
        source: "/:locale(vi|en)/maps",
        destination: "/:locale/map",
        permanent: true,
      },
      {
        source: "/maps",
        destination: "/vi/map",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/image/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:all*(ico|png|jpg|jpeg|webp|svg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/:all*(mp4|webm)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/sitemap-cafes-:district([a-z0-9-]+).xml",
        destination: "/sitemaps/cafes/:district",
      },
      {
        source: "/api-proxy/:path*",
        destination: `${API_URL}/:path*`,
      },
    ];
  },
  webpack(config, { dev, webpack }) {
    if (!dev) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /@\/apis\/cafes\/dev-fallback$/,
          path.join(process.cwd(), "src/apis/cafes/prod-fallback.ts"),
        ),
      );
    }
    return config;
  },
  images: {
    unoptimized: true,
    qualities: [48, 58, 75, 85, 88, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "img.cafemaps.net",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  logging: {
    browserToTerminal: false,
  },
  allowedDevOrigins: [
    "192.168.2.89:3000",
    "192.168.1.186:3000",
    "192.168.2.25:3000",
    "172.16.0.135:3000",
    "192.168.2.191:3000",
    "192.168.10.239",
    "192.168.1.125",
    "192.168.1.90",
    "192.168.2.225",
    "192.168.2.94",
    "192.168.1.18",
    "10.0.10.182",
    "172.19.144.135",
  ],
};

export default withNextIntl(nextConfig);
