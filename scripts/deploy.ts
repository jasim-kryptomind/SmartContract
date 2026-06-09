import { network } from "hardhat";

async function main() {
  const { ethers } = await network.create();

  const token = await ethers.deployContract("AssignmentToken", [], {
    maxFeePerGas: ethers.parseUnits("3", "gwei"),
    maxPriorityFeePerGas: ethers.parseUnits("1", "gwei"),
  });

  await token.waitForDeployment();

  console.log("Assignment Token deployed to:", await token.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});