import { IBranch } from "./branches.interface.js"
import { BranchesModel } from "./branches.model.js"

const BranchesServiceGet = () => {
}

const BranchesServiceCreate = async (payload : IBranch) =>{
    const branch = await BranchesModel.create(payload);
    console.log(branch);
    return branch;
}

export const BranchesService = {
    BranchesServiceGet,
    BranchesServiceCreate,
}
