import express from "express";
import { handleLogin } from "../controllers/loginController.js";

const loginRoutes = express.Router();

// signup route
loginRoutes.get("/", handleLogin);

export default handleLogin;