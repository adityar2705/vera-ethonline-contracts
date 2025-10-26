const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RevenueBond", function () {
  //defining required variables
  let bond;
  let owner;
  let municipality;
  let investor1;
  let investor2;
  let investor3;

  //constants declared that we need for the functions
  const FUNDING_GOAL = ethers.parseEther("1.0"); // 1 ETH
  const INTEREST_RATE = 900; // 9%
  const DURATION = 36; // months
  const MIN_INVESTMENT = ethers.parseEther("0.0001");

  beforeEach(async function () {
    [owner, municipality, investor1, investor2, investor3] = await ethers.getSigners();

    //deploy a new revenue bond of a new location
    const RevenueBondFactory = await ethers.getContractFactory("RevenueBond");
    bond = await RevenueBondFactory.deploy(
      "Smart Parking Indiranagar",
      "INDI-PARK",
      "50-spot Smart Parking Facility",
      FUNDING_GOAL,
      INTEREST_RATE,
      DURATION,
      municipality.address
    );
    await bond.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set correct name and symbol", async function () {
      expect(await bond.name()).to.equal("Smart Parking Indiranagar");
      expect(await bond.symbol()).to.equal("INDI-PARK");
    });

    it("Should set correct project parameters", async function () {
      expect(await bond.fundingGoal()).to.equal(FUNDING_GOAL);
      expect(await bond.interestRate()).to.equal(INTEREST_RATE);
      expect(await bond.projectDuration()).to.equal(DURATION);
      expect(await bond.municipality()).to.equal(municipality.address);
    });

    it("Should initialize as active and not funded", async function () {
      expect(await bond.isActive()).to.be.true;
      expect(await bond.isFunded()).to.be.false;
      expect(await bond.projectCompleted()).to.be.false;
    });

    it("Should have zero initial state", async function () {
      expect(await bond.totalRaised()).to.equal(0);
      expect(await bond.investorCount()).to.equal(0);
      expect(await bond.totalRevenueDistributed()).to.equal(0);
    });
  });

  describe("Investment", function () {
    it("Should allow investment above minimum", async function () {
      const investAmount = ethers.parseEther("0.01"); // 0.01 ETH

      await expect(
        bond.connect(investor1).invest({ value: investAmount })
      ).to.emit(bond, "Invested")
        .withArgs(investor1.address, investAmount, investAmount);

      expect(await bond.totalRaised()).to.equal(investAmount);
      expect(await bond.balanceOf(investor1.address)).to.equal(investAmount);
    });

    it("Should reject investment below minimum", async function () {
      const tooSmall = ethers.parseEther("0.00001"); // Below 0.0001 ETH

      await expect(
        bond.connect(investor1).invest({ value: tooSmall })
      ).to.be.revertedWith("Below minimum");
    });

    it("Should mint tokens 1:1 with investment", async function () {
      const investAmount = ethers.parseEther("0.5");

      await bond.connect(investor1).invest({ value: investAmount });

      expect(await bond.balanceOf(investor1.address)).to.equal(investAmount);
    });

    it("Should track investor count correctly", async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.1") });
      expect(await bond.investorCount()).to.equal(1);

      await bond.connect(investor2).invest({ value: ethers.parseEther("0.1") });
      expect(await bond.investorCount()).to.equal(2);

      // Same investor invests again - count should not increase
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.1") });
      expect(await bond.investorCount()).to.equal(2);
    });

    it("Should auto-whitelist investors", async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.1") });
      expect(await bond.isWhitelisted(investor1.address)).to.be.true;
    });

    it("Should track individual investment amounts", async function () {
      const amount1 = ethers.parseEther("0.2");
      const amount2 = ethers.parseEther("0.3");

      await bond.connect(investor1).invest({ value: amount1 });
      await bond.connect(investor1).invest({ value: amount2 });

      expect(await bond.investmentAmount(investor1.address)).to.equal(amount1 + amount2);
    });

    it("Should reject investment exceeding funding goal", async function () {
      // First investor fills most of the goal
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.95") });

      // Second investor tries to exceed goal
      await expect(
        bond.connect(investor2).invest({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Exceeds goal");
    });

    it("Should mark project as funded when goal reached", async function () {
      await bond.connect(investor1).invest({ value: FUNDING_GOAL });

      expect(await bond.isFunded()).to.be.true;
      expect(await bond.totalRaised()).to.equal(FUNDING_GOAL);
    });

    it("Should emit ProjectFunded event when goal reached", async function () {
      await expect(
        bond.connect(investor1).invest({ value: FUNDING_GOAL })
      ).to.emit(bond, "ProjectFunded")
        .withArgs(FUNDING_GOAL);
    });

    it("Should reject investment after project is funded", async function () {
      await bond.connect(investor1).invest({ value: FUNDING_GOAL });

      await expect(
        bond.connect(investor2).invest({ value: MIN_INVESTMENT })
      ).to.be.revertedWith("Already funded");
    });

    it("Should reject investment when project is paused", async function () {
      await bond.connect(owner).pauseProject();

      await expect(
        bond.connect(investor1).invest({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Project not active");
    });
  });

  describe("Returns Calculation", function () {
    beforeEach(async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.5") });
    });

    it("Should calculate expected returns correctly", async function () {
      const investment = ethers.parseEther("0.5");
      const expectedReturns = (investment * BigInt(INTEREST_RATE)) / 10000n;

      const calculatedReturns = await bond.calculateExpectedReturns(investor1.address);
      expect(calculatedReturns).to.equal(expectedReturns);
    });

    it("Should return zero for non-investors", async function () {
      expect(await bond.calculateExpectedReturns(investor2.address)).to.equal(0);
    });

    it("Should update returns calculation after additional investment", async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.2") });

      const totalInvestment = ethers.parseEther("0.7");
      const expectedReturns = (totalInvestment * BigInt(INTEREST_RATE)) / 10000n;

      expect(await bond.calculateExpectedReturns(investor1.address)).to.equal(expectedReturns);
    });
  });

  describe("Project Statistics", function () {
    beforeEach(async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.3") });
      await bond.connect(investor2).invest({ value: ethers.parseEther("0.2") });
    });

    it("Should return correct project stats", async function () {
      const stats = await bond.getProjectStats();

      expect(stats._totalRaised).to.equal(ethers.parseEther("0.5"));
      expect(stats._fundingGoal).to.equal(FUNDING_GOAL);
      expect(stats._investorCount).to.equal(2);
      expect(stats._interestRate).to.equal(INTEREST_RATE);
      expect(stats._isFunded).to.be.false;
      expect(stats._isActive).to.be.true;
    });

    it("Should update stats after project is funded", async function () {
      await bond.connect(investor3).invest({ value: ethers.parseEther("0.5") });

      const stats = await bond.getProjectStats();
      expect(stats._isFunded).to.be.true;
      expect(stats._totalRaised).to.equal(FUNDING_GOAL);
    });
  });

  describe("Investor Data", function () {
    beforeEach(async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.4") });
    });

    it("Should return correct investor data", async function () {
      const data = await bond.getInvestorData(investor1.address);

      expect(data.tokenBalance).to.equal(ethers.parseEther("0.4"));
      expect(data.investmentValue).to.equal(ethers.parseEther("0.4"));
      expect(data.whitelisted).to.be.true;
      
      const expectedReturns = (ethers.parseEther("0.4") * BigInt(INTEREST_RATE)) / 10000n;
      expect(data.expectedReturns).to.equal(expectedReturns);
    });

    it("Should return zero data for non-investor", async function () {
      const data = await bond.getInvestorData(investor2.address);

      expect(data.tokenBalance).to.equal(0);
      expect(data.investmentValue).to.equal(0);
      expect(data.expectedReturns).to.equal(0);
      expect(data.whitelisted).to.be.false;
    });
  });

  describe("Whitelist Management", function () {
    it("Should allow admin to whitelist addresses", async function () {
      await bond.connect(owner).addToWhitelist(investor1.address);
      expect(await bond.isWhitelisted(investor1.address)).to.be.true;
    });

    it("Should emit WhitelistUpdated event", async function () {
      await expect(
        bond.connect(owner).addToWhitelist(investor1.address)
      ).to.emit(bond, "WhitelistUpdated")
        .withArgs(investor1.address, true);
    });

    it("Should allow admin to remove from whitelist", async function () {
      await bond.connect(owner).addToWhitelist(investor1.address);
      await bond.connect(owner).removeFromWhitelist(investor1.address);
      expect(await bond.isWhitelisted(investor1.address)).to.be.false;
    });

    it("Should reject non-admin whitelist changes", async function () {
      await expect(
        bond.connect(investor1).addToWhitelist(investor2.address)
      ).to.be.revertedWith("Only admin");
    });

    it("Should allow batch whitelisting", async function () {
      const addresses = [investor1.address, investor2.address, investor3.address];
      
      await bond.connect(owner).batchWhitelist(addresses);

      for (const addr of addresses) {
        expect(await bond.isWhitelisted(addr)).to.be.true;
      }
    });
  });

  describe("Transfer Restrictions", function () {
    beforeEach(async function () {
      // Investor1 invests and gets tokens (auto-whitelisted)
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.5") });
    });

    it("Should allow transfer to whitelisted address", async function () {
      // Whitelist investor2
      await bond.connect(owner).addToWhitelist(investor2.address);

      // Transfer should work
      await bond.connect(investor1).transfer(
        investor2.address,
        ethers.parseEther("0.1")
      );

      expect(await bond.balanceOf(investor2.address)).to.equal(ethers.parseEther("0.1"));
    });

    it("Should block transfer to non-whitelisted address", async function () {
      // investor2 is not whitelisted
      await expect(
        bond.connect(investor1).transfer(
          investor2.address,
          ethers.parseEther("0.1")
        )
      ).to.be.revertedWith("Recipient not whitelisted");
    });

    it("Should allow transfer after recipient is whitelisted", async function () {
      // Initially blocked
      await expect(
        bond.connect(investor1).transfer(investor2.address, ethers.parseEther("0.1"))
      ).to.be.revertedWith("Recipient not whitelisted");

      // Whitelist investor2
      await bond.connect(owner).addToWhitelist(investor2.address);

      // Now should work
      await bond.connect(investor1).transfer(
        investor2.address,
        ethers.parseEther("0.1")
      );

      expect(await bond.balanceOf(investor2.address)).to.equal(ethers.parseEther("0.1"));
    });

    it("Should allow transfer between two whitelisted addresses", async function () {
      // Both investors invest (auto-whitelisted)
      await bond.connect(investor2).invest({ value: ethers.parseEther("0.3") });

      // Transfer from investor1 to investor2
      await bond.connect(investor1).transfer(
        investor2.address,
        ethers.parseEther("0.2")
      );

      expect(await bond.balanceOf(investor1.address)).to.equal(ethers.parseEther("0.3"));
      expect(await bond.balanceOf(investor2.address)).to.equal(ethers.parseEther("0.5"));
    });
  });

  describe("Municipality Functions", function () {
    beforeEach(async function () {
      // Fund the project
      await bond.connect(investor1).invest({ value: FUNDING_GOAL });
    });

    it("Should allow municipality to withdraw funds", async function () {
      const initialBalance = await ethers.provider.getBalance(municipality.address);

      await bond.connect(municipality).withdrawFunds();

      const finalBalance = await ethers.provider.getBalance(municipality.address);
      expect(finalBalance).to.be.greaterThan(initialBalance);
    });

    it("Should reject non-municipality withdrawal", async function () {
      await expect(
        bond.connect(investor1).withdrawFunds()
      ).to.be.revertedWith("Only municipality");
    });

    it("Should reject withdrawal before project is funded", async function () {
      // Deploy new unfunded bond
      const RevenueBondFactory = await ethers.getContractFactory("RevenueBond");
      const newBond = await RevenueBondFactory.deploy(
        "Test Project",
        "TEST",
        "Description",
        FUNDING_GOAL,
        INTEREST_RATE,
        DURATION,
        municipality.address
      );

      await expect(
        newBond.connect(municipality).withdrawFunds()
      ).to.be.revertedWith("Not funded");
    });

    it("Should allow municipality to distribute revenue", async function () {
      const revenueAmount = ethers.parseEther("0.1");

      await expect(
        bond.connect(municipality).distributeRevenue({ value: revenueAmount })
      ).to.emit(bond, "RevenueDistributed");

      expect(await bond.totalRevenueDistributed()).to.equal(revenueAmount);
    });

    it("Should allow municipality to complete project", async function () {
      await expect(
        bond.connect(municipality).completeProject()
      ).to.emit(bond, "ProjectCompleted");

      expect(await bond.projectCompleted()).to.be.true;
    });

    it("Should reject non-municipality from completing project", async function () {
      await expect(
        bond.connect(investor1).completeProject()
      ).to.be.revertedWith("Only municipality");
    });
  });

  describe("Admin Functions", function () {
    it("Should allow admin to pause project", async function () {
      await bond.connect(owner).pauseProject();
      expect(await bond.isActive()).to.be.false;
    });

    it("Should allow admin to resume project", async function () {
      await bond.connect(owner).pauseProject();
      await bond.connect(owner).resumeProject();
      expect(await bond.isActive()).to.be.true;
    });

    it("Should reject non-admin pause", async function () {
      await expect(
        bond.connect(investor1).pauseProject()
      ).to.be.revertedWith("Only admin");
    });

    it("Should reject investment when paused", async function () {
      await bond.connect(owner).pauseProject();

      await expect(
        bond.connect(investor1).invest({ value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Project not active");
    });

    it("Should allow investment after resume", async function () {
      await bond.connect(owner).pauseProject();
      await bond.connect(owner).resumeProject();

      await expect(
        bond.connect(investor1).invest({ value: ethers.parseEther("0.1") })
      ).to.not.be.reverted;
    });
  });

  describe("Edge Cases", function () {
    it("Should handle exact funding goal investment", async function () {
      await bond.connect(investor1).invest({ value: FUNDING_GOAL });

      expect(await bond.totalRaised()).to.equal(FUNDING_GOAL);
      expect(await bond.isFunded()).to.be.true;
    });

    it("Should handle multiple small investments reaching goal", async function () {
      for (let i = 0; i < 10; i++) {
        await bond.connect(investor1).invest({ value: ethers.parseEther("0.1") });
      }

      expect(await bond.isFunded()).to.be.true;
    });

    it("Should maintain accurate balances across multiple operations", async function () {
      await bond.connect(investor1).invest({ value: ethers.parseEther("0.3") });
      await bond.connect(investor2).invest({ value: ethers.parseEther("0.2") });
      
      await bond.connect(owner).addToWhitelist(investor3.address);
      await bond.connect(investor1).transfer(investor3.address, ethers.parseEther("0.1"));

      expect(await bond.balanceOf(investor1.address)).to.equal(ethers.parseEther("0.2"));
      expect(await bond.balanceOf(investor2.address)).to.equal(ethers.parseEther("0.2"));
      expect(await bond.balanceOf(investor3.address)).to.equal(ethers.parseEther("0.1"));
      expect(await bond.totalRaised()).to.equal(ethers.parseEther("0.5"));
    });
  });
});