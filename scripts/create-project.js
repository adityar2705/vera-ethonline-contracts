const { ethers } = require("hardhat");

async function main() {
  const factoryAddress = "0x5a53fB9862021a8e6468fa47CF6a49cA858C8C87";
  const municipalityAddress = "0xFe7d7E955154B410205b64064De214D1E060Ff63"; 

  const ProjectFactory = await ethers.getContractFactory("ProjectFactory");
  const factory = ProjectFactory.attach(factoryAddress);

  console.log(`Connected to ProjectFactory at: ${factory.target}`);

  const name = "Bengaluru E-Mobility Grid";
  const symbol = "EV-GRID";
  const description = "A network of 25 fast-charging EV stations.";
  const fundingGoal = ethers.parseEther("5.0");
  const interestRate = 700;
  const duration = 40;

  console.log("Sending transaction to create a new RevenueBond project...");
  const tx = await factory.createProject(
    name,
    symbol,
    description,
    fundingGoal,
    interestRate,
    duration,
    municipalityAddress
  );

  const receipt = await tx.wait();
  console.log("Transaction successful! Hash:", tx.hash);

  const event = receipt.logs.find(log => log.eventName === 'ProjectCreated');
  if (event) {
    const newBondAddress = event.args.projectAddress;
    console.log("----------------------------------------------------");
    console.log(`✅ New RevenueBond contract created at: ${newBondAddress}`);
    console.log("----------------------------------------------------");
  } else {
    console.error("Could not find the ProjectCreated event in the transaction logs.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
});