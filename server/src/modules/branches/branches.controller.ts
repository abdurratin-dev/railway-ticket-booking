import { NextFunction, Request, Response } from "express";
import { BranchesService } from "./branches.service.js";

export const BranchesControllerGet = (req: Request, res: Response, next : NextFunction ) => {
    try{res.status(200).json({
        success: true,
        message: 'Branches route is working',
        data: BranchesService.BranchesServiceGet
    })}catch(error){
        next(error)
    }
}

export const BranchesControllerCreate = async (req: Request, res: Response, next : NextFunction ) => {
    try{
        const result = await BranchesService.BranchesServiceCreate(req.body)
        res.status(200).json({
        success: true,
        message: 'Branches route is working',
        data: result
    })}catch(error){
        next(error)
    }
}