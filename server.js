import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import signupRoutes from "./routes/signupRouter.js";
import SignupGoogleRouter from "./routes/googleSignupRouter.js";
import handleLogin from "./routes/loginRouter.js";
import googleloginRouter from "./routes/googleloginRouter.js";
import productsRouter from "./routes/productsRouter.js";
import usersRouter from "./routes/usersRouter.js";
import sellerRouter from "./routes/sellerRouter.js";
import jwtRouter from "./routes/verifyJwtRouter.js";
import refreshTokenRouter from "./routes/refreshTokenRouter.js";
import logoutRouter from "./routes/logoutRouter.js";
import { corsOptions } from "./config/cors.js";
import {
  helmetMiddleware,
  generalLimiter,
  authLimiter,
  refreshLimiter,
  passwordResetLimiter,
  contactLimiter,
  JSON_BODY_LIMIT,
  URLENCODED_BODY_LIMIT,
} from "./config/security.js";
import connectDB from "./config/db.js";
import passwordResetRouter from "./routes/passwordResetRouter.js";
import signupVerificationRouter from "./routes/signupVerificationRouter.js";
import contactRouter from "./routes/contactRouter.js";
import adminRouter from "./routes/adminRouter.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFound.js";
import { mongoSanitizeMiddleware } from "./middlewares/mongoSanitize.js";
import { validateEnv } from "./utils/envCheck.js";

validateEnv();

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

connectDB();

app.use(helmetMiddleware);
app.use(cors(corsOptions));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(generalLimiter);
app.use(cookieParser());
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: URLENCODED_BODY_LIMIT }));
app.use(mongoSanitizeMiddleware);

app.use("/signup", authLimiter, signupRoutes);
app.use("/googleSignup", authLimiter, SignupGoogleRouter);
app.use("/login", authLimiter, handleLogin);
app.use("/googleLogin", authLimiter, googleloginRouter);
app.use("/products", productsRouter);
app.use("/users", usersRouter);
app.use("/seller", sellerRouter);
app.use("/refresh", refreshLimiter, refreshTokenRouter);
app.use("/logout", logoutRouter);
app.use("/verify", jwtRouter);
app.use("/auth", passwordResetLimiter, passwordResetRouter);
app.use("/auth", passwordResetLimiter, signupVerificationRouter);
app.use("/contact", contactLimiter, contactRouter);
app.use("/admin", adminRouter);

app.get("/", (_req, res) => {
  res.json({ success: true, message: "API is working" });
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
