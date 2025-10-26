const { ethers } = require("hardhat");

async function main() {
  // --- CONFIGURATION ---
  // Paste the address of the RevenueBond contract you want to send revenue to
  const revenueBondAddress = "0x26f0927366871eaa957D24a63f3234F825789350"; 
  
  // The amount of revenue to distribute (e.g., 0.1 ETH)
  const revenueAmount = ethers.parseEther("0.1"); 
  // --- END CONFIGURATION ---

  const [municipality] = await ethers.getSigners();
  console.log(`Using account: ${municipality.address} as the municipality.`);

  const RevenueBond = await ethers.getContractFactory("RevenueBond");
  const bond = RevenueBond.attach(revenueBondAddress);

  console.log(`Sending ${ethers.formatEther(revenueAmount)} ETH revenue to project at ${bond.target}...`);
  
  // Call the distributeRevenue function, sending ETH with the transaction
  const tx = await bond.connect(municipality).distributeRevenue({ value: revenueAmount });

  await tx.wait();

  console.log("✅ Revenue distributed successfully!");
  console.log("Transaction Hash:", tx.hash);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });