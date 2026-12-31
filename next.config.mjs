/** @type {import('next').NextConfig} */
const nextConfig = {
  // Admin uploads (images and PDFs up to 5 MB) go through server actions.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async redirects() {
    return [
      { source: "/crm", destination: "/admin/crm", permanent: false },
      { source: "/crm/:path((?!login$|login/).*)", destination: "/admin/crm/:path", permanent: false },
    ];
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }];
  },
};
export default nextConfig;
