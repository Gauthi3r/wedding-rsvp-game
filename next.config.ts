import type { NextConfig } from "next";

// Nothing runs on a server: the build is a folder of files that any host can serve.
const nextConfig: NextConfig = { output: "export", turbopack: { root: process.cwd() } };

export default nextConfig;
