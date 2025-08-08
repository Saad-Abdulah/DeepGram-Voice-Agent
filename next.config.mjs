/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/agent",
  redirects: () => [{ source: "/", destination: "/agent", permanent: false, basePath: false }],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.deepgram.com",
        port: "",
        pathname: "/examples/avatars/**",
      },
    ],
  },

  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Don't attempt to load server-only modules on the client side
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
        stream: false,
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
        process: false,
      };
    }

    // Handle node: protocol imports
    config.resolve.alias = {
      ...config.resolve.alias,
      'node:process': 'process',
      'node:fs': 'fs',
      'node:path': 'path',
      'node:os': 'os',
      'node:crypto': 'crypto',
      'node:stream': 'stream',
      'node:util': 'util',
      'node:buffer': 'buffer',
      'node:events': 'events',
      'node:querystring': 'querystring',
      'node:url': 'url',
      'node:http': 'http',
      'node:https': 'https',
      'node:zlib': 'zlib',
      'node:assert': 'assert',
      'node:constants': 'constants',
      'node:domain': 'domain',
      'node:punycode': 'punycode',
      'node:string_decoder': 'string_decoder',
      'node:timers': 'timers',
      'node:tty': 'tty',
      'node:vm': 'vm',
    };
    
    return config;
  },
};

export default nextConfig;
