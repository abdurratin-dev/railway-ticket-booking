import { Router } from "express";
import { BranchesControllerCreate, BranchesControllerGet } from "./branches.controller.js";

const BranchesRouter = Router()

BranchesRouter.get('/', BranchesControllerGet)
BranchesRouter.post('/', BranchesControllerCreate)

export default BranchesRouter;