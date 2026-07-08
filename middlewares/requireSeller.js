export function requireSeller(req, res, next) {
  if (!req.user) return res.sendStatus(401);
  if (!req.user.isSeller) {
    return res.status(403).json({
      success: false,
      message: "Seller account required",
    });
  }
  next();
}
