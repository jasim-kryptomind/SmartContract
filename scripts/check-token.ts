import { network } from "hardhat";

async function main() {
  const { ethers } = await network.create();
  const tokenAddress = process.env.ASSIGNMENT_TOKEN_ADDRESS;

  if (!tokenAddress) {
    throw new Error("Missing ASSIGNMENT_TOKEN_ADDRESS in .env");
  }

  const [deployer] = await ethers.getSigners();

  const token = await ethers.getContractAt("AssignmentToken", tokenAddress);

  const name = await token.name();
  const symbol = await token.symbol();
  const decimals = await token.decimals();
  const totalSupply = await token.totalSupply();
  const deployerBalance = await token.balanceOf(deployer.address);

  console.log("Connected wallet:", deployer.address);
  console.log("Token name:", name);
  console.log("Token symbol:", symbol);
  console.log("Token decimals:", decimals.toString());
  console.log("Total supply:", ethers.formatUnits(totalSupply, decimals));
  console.log("Deployer balance:", ethers.formatUnits(deployerBalance, decimals));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
