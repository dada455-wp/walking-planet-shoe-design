import type { NextConfig } from 'next';

const previewAssetPrefix = process.env.EDGEONE_PREVIEW_ASSET_PREFIX;

const nextConfig: NextConfig = {
  // EdgeOne Pages preview deploys serve static assets under a prefixed path.
  ...(previewAssetPrefix ? { assetPrefix: previewAssetPrefix } : {}),
  images: { unoptimized: true },
  // Native / Node-only packages must be resolved on the server side, not bundled.
  serverExternalPackages: ['@libsql/client', '@huggingface/transformers'],
};

export default nextConfig;
