import mongoose, { Schema, model} from 'mongoose'
import { IBranch } from './branches.interface.js'
const branchesSchema = new Schema<IBranch>({
    code : {
        type : String,
        required : true,
        unique : true,
    },
    name : {
        type : String,
        required : true,
    },
    division : {
        type : String,
        required : true,
    },
    district : {
        type : String,
        required : true,
    },
    address : {
        type : String,
        required : true,
    },
    isActive : {
        type : Boolean,
        required : true,
    }
},{
    timestamps : true,
})

export const BranchesModel = mongoose.model<IBranch>('Branches', branchesSchema)