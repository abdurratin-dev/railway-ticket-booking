import { IBranch } from "./branches.interface.js";
import { BranchesModel } from "./branches.model.js";

const getBranches = async () => {
  const branches = await BranchesModel.find();
  return branches;
};

const createBranch = async (payload: IBranch) => {
  const branch = await BranchesModel.create(payload);
  console.log(branch);
  return branch;
};

const getBranchById = async (id: string) => {
  const branch = await BranchesModel.findById(id);
  if (!branch) {
    throw new Error(`Branch with id ${id} not found.`);
  }
  return branch;
};

export const BranchesService = {
  getBranches,
  createBranch,
  getBranchById
};
