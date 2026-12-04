import { Router } from "express";
import BranchesRouter from "../modules/branches/branches.route.js";

interface Routes{
    path: string;
    route : Router
}
const router = Router();

const routes : Routes[]= [
    {
        path: "/branches",
        route: BranchesRouter,
    }
]

routes.forEach((route) => {
    router.use(route.path, route.route)
})

export default router