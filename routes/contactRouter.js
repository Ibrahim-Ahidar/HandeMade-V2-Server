import { Router } from "express";
import { submitContact } from "../controllers/contactController.js";

const contactRouter = Router();

contactRouter.post("/", submitContact);

export default contactRouter;
