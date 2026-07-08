import { isValidObjectId } from "../utils/validators.js";

export function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!isValidObjectId(value)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID format",
      });
    }
    next();
  };
}
