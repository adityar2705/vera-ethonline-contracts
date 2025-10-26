const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // The oracle script is run by the municipality's/admin's account
  const [oracleRunner] = await ethers.getSigners();
  console.log(`Oracle is running with account: ${oracleRunner.address}`);

  // 1. Read the off-chain revenue data source
  const revenueDataPath = path.join(__dirname, '..', 'revenue-data.json');
  if (!fs.existsSync(revenueDataPath)) {
    console.error("❌ Error: revenue-data.json not found in the project root.");
    console.error("Please create it and add your project addresses and revenue amounts.");
    return;
  }
  const revenueData = JSON.parse(fs.readFileSync(revenueDataPath, "utf8"));

  const projectAddresses = Object.keys(revenueData);
  if (projectAddresses.length === 0) {
    console.log("No projects found in revenue-data.json. Exiting.");
    return;
  }
  
  console.log(`Found ${projectAddresses.length} project(s) to process.`);

  // 2. For each project, connect to it and distribute the specified revenue
  for (const projectAddress of projectAddresses) {
    const projectInfo = revenueData[projectAddress];
    const revenueAmount = ethers.parseEther(projectInfo.dailyRevenue);

    console.log("\n----------------------------------------------------");
    console.log(`Processing project: ${projectInfo.projectName} (${projectAddress})`);
    console.log(`Distributing revenue of: ${ethers.formatEther(revenueAmount)} ETH`);

    try {
      const RevenueBond = await ethers.getContractFactory("RevenueBond");
      const bond = RevenueBond.attach(projectAddress);

      // 3. Call the existing distributeRevenue function on-chain
      const tx = await bond.connect(oracleRunner).distributeRevenue({ value: revenueAmount });
      await tx.wait();

      console.log(`✅ Revenue distributed successfully!`);
      console.log(`Transaction Hash: ${tx.hash}`);

    } catch (error) {
      console.error(`❌ Failed to distribute revenue for ${projectInfo.projectName}:`, error.message);
    }
  }
  console.log("\n----------------------------------------------------");
  console.log("Oracle run complete.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

    

