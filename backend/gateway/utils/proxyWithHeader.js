import proxy from "express-http-proxy";

export const proxyWithHeader = (serviceUrl, routePrefix, options = {}) => {
  return proxy(serviceUrl, {
    ...options,
    proxyReqPathResolver: (req) =>
      req.originalUrl.replace(new RegExp(`^${routePrefix}`), ""),
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      if(srcReq.user) {
        proxyReqOpts.headers['x-user-id'] = String(srcReq.user.userId);
      }
      return proxyReqOpts;
    }
  });
};
