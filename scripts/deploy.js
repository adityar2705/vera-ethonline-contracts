const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);

  const ProjectFactory = await ethers.getContractFactory("ProjectFactory");
  const factory = await ProjectFactory.deploy();
  await factory.waitForDeployment();

  console.log(`ProjectFactory deployed to: ${factory.target}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
});