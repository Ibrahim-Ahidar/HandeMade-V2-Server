import {verifyJWT} from "../middlewares/verifyJWT.js"
import express from "express"
const jwtRouter = express.Router();

jwtRouter.get("/", verifyJWT, (req, res) => {
    res.sendStatus(200);
});
export default jwtRouter;