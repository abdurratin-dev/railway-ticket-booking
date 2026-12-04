import { Router } from "express";
import { BranchesControllerGet } from "./branches.controller.js";

const BranchesRouter = Router()

BranchesRouter.get('/', BranchesControllerGet)

export default BranchesRouter;