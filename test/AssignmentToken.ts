import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("AssignmentToken", function () {
  async function deployAssignmentToken() {
    const [owner, otherAccount] = await ethers.getSigners();
    const token = await ethers.deployContract("AssignmentToken");

    return { token, owner, otherAccount };
  }

  it("deploys with the expected token details", async function () {
    const { token } = await deployAssignmentToken();

    expect(await token.name()).to.equal("Assignment Token");
    expect(await token.symbol()).to.equal("AST");
    expect(await token.decimals()).to.equal(18n);
  });

  it("mints the full initial supply to the deployer", async function () {
    const { token, owner } = await deployAssignmentToken();
    const expectedSupply = ethers.parseUnits("1000000", 18);

    expect(await token.totalSupply()).to.equal(expectedSupply);
    expect(await token.balanceOf(owner.address)).to.equal(expectedSupply);
  });

  it("transfers tokens between accounts", async function () {
    const { token, owner, otherAccount } = await deployAssignmentToken();
    const amount = ethers.parseUnits("250", 18);

    await token.transfer(otherAccount.address, amount);

    expect(await token.balanceOf(otherAccount.address)).to.equal(amount);
    expect(await token.balanceOf(owner.address)).to.equal(
      ethers.parseUnits("999750", 18),
    );
  });
});
