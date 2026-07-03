const logger = (req, res, next) => {
  const start     = Date.now();
  const timestamp = new Date().toISOString();
  res.on('finish', () => {
    const duration    = Date.now() - start;
    const statusColor =
      res.statusCode >= 500 ? '\x1b[31m' :
      res.statusCode >= 400 ? '\x1b[33m' :
      res.statusCode >= 200 ? '\x1b[32m' : '\x1b[0m';
    console.log(`${statusColor}[${timestamp}] ${req.method} ${req.path} → ${res.statusCode} (${duration}ms)\x1b[0m`);
  });
  next();
};
module.exports = logger;