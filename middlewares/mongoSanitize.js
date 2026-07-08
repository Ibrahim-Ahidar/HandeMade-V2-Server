import mongoSanitizeLib from "express-mongo-sanitize";

const sanitize = mongoSanitizeLib.sanitize;

/**
 * Express 5 makes req.query read-only; express-mongo-sanitize mutates query
 * and throws. Sanitize body + params only; query is validated per-route.
 */
export function mongoSanitizeMiddleware(req, _res, next) {
  try {
    if (req.body && typeof req.body === "object") {
      req.body = sanitize(req.body);
    }

    if (req.params && typeof req.params === "object") {
      for (const key of Object.keys(req.params)) {
        req.params[key] = sanitize(req.params[key]);
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}
