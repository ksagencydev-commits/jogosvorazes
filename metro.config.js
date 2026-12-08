const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');

const enhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (handler, server) => {
  const nextHandler = enhance ? enhance(handler, server) : handler;
  return (request, response, next) => {
    response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return nextHandler(request, response, next);
  };
};
module.exports = config;
