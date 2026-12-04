import { NextFunction, Request, Response } from "express";
import { BranchesService } from "./branches.service.js";

export const BranchesControllerGet = async (req: Request, res: Response, next : NextFunction ) => {
    try{
        const data = await BranchesService.getBranches()
        res.status(200).json({
        success: true,
        message: 'Branches route is working',
        data,
    })}catch(error){
        next(error)
    }
}

export const BranchesControllerCreate = async (req: Request, res: Response, next : NextFunction ) => {
    try{
        const result = await BranchesService.createBranch(req.body)
        res.status(200).json({
        success: true,
        message: 'Branches route is working',
        data: result
    })}catch(error){
        next(error)
    }
}

export const BranchesControllerGetById = async (req: Request, res: Response, next : NextFunction ) => {
    try{
        const id = req.params.id as string
        const data = await BranchesService.getBranchById(id)
        res.status(200).json({
        success: true,
        message: 'Branches route is working',
        data,
    })}catch(error){
        next(error)
    }
}