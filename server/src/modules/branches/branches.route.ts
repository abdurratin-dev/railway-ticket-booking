import { Router } from "express";
import { BranchesControllerCreate, BranchesControllerGet, BranchesControllerGetById } from "./branches.controller.js";

const BranchesRouter = Router()

BranchesRouter.get('/', BranchesControllerGet)
BranchesRouter.post('/', BranchesControllerCreate)
BranchesRouter.get('/:id', BranchesControllerGetById)

export default BranchesRouter;