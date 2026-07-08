import express from "express";
import { handleNewUser } from "../controllers/signupController.js";

const signupRoutes = express.Router();

// signup route
signupRoutes.post("/", handleNewUser);

export default signupRoutes;