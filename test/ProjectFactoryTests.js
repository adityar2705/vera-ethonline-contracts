// SPDX-License-Identifier: UNLICENSED
const { expect } = require("chai");
const { ethers } = require("hardhat");

//main test suite for the ProjectFactory contract
describe("ProjectFactory", function () {
  //declare variables to be used across tests
  let factory;
  let admin;
  let municipality;
  let randomUser;

  //this hook runs before each test, deploying a fresh contract instance
  beforeEach(async function () {
    //get signers from hardhat
    [admin, municipality, randomUser] = await ethers.getSigners();

    //deploy the ProjectFactory contract
    const ProjectFactory = await ethers.getContractFactory("ProjectFactory");
    factory = await ProjectFactory.deploy();
    await factory.waitForDeployment();
  });

  //test suite for the initial state of the contract upon deployment
  describe("Deployment", function () {
    it("should correctly set the deployer of the contract as the admin", async function () {
      //check if the admin variable is set to the address of the owner/deployer
      expect(await factory.admin()).to.equal(admin.address);
    });

    it("should initialize with a project count of zero", async function () {
      //check if the initial project count is 0
      expect(await factory.projectCount()).to.equal(0);
    });

    it("should initialize with an empty array of projects", async function () {
      //check if the initial array of all projects is empty
      const allProjects = await factory.getAllProjects();
      expect(allProjects.length).to.equal(0);
    });
  });

  //test suite for the core functionality: creating new RevenueBond projects
  describe("Project Creation", function () {
    it("should allow the admin to create a new project and update state correctly", async function () {
      //define parameters for the new project
      const name = "Downtown Revitalization";
      const symbol = "VERA-DOWN";
      const fundingGoal = ethers.parseEther("100");

      //admin creates a new project
      const tx = await factory.connect(admin).createProject(
        name,
        symbol,
        "A project to revitalize the downtown area.",
        fundingGoal,
        950, //9.5% interest rate
        60,  //60 months duration
        municipality.address
      );
      await tx.wait(); //wait for the transaction to be mined

      //check that the project count has incremented to 1
      expect(await factory.projectCount()).to.equal(1);

      //check that the allProjects array now contains one address
      const allProjects = await factory.getAllProjects();
      expect(allProjects.length).to.equal(1);

      //check that the factory correctly marks the new project address as valid
      const newProjectAddress = allProjects[0];
      expect(await factory.isValidProject(newProjectAddress)).to.be.true;
    });

    it("should emit a ProjectCreated event upon successful creation", async function () {
      //expect the createProject transaction to emit the 'ProjectCreated' event
      await expect(
        factory.connect(admin).createProject(
          "Community Park",
          "VERA-PARK",
          "A new community park.",
          ethers.parseEther("50"),
          700,
          36,
          municipality.address
        )
      ).to.emit(factory, "ProjectCreated");
    });

    it("should create a RevenueBond contract with the correct parameters", async function () {
      //define the parameters that will be passed to the factory
      const name = "Smart Highway";
      const symbol = "VERA-HWY";
      const description = "Upgrade of Highway 101.";
      const fundingGoal = ethers.parseEther("250");
      const interestRate = 875; // 8.75%
      const duration = 120; // 120 months

      //call the factory to create the project and get the returned address
      const newBondAddress = await factory.connect(admin).createProject.staticCall(
        name,
        symbol,
        description,
        fundingGoal,
        interestRate,
        duration,
        municipality.address
      );
      
      //actually execute the transaction
      await factory.connect(admin).createProject(name, symbol, description, fundingGoal, interestRate, duration, municipality.address);

      //get a contract instance of the newly created RevenueBond
      const newBond = await ethers.getContractAt("RevenueBond", newBondAddress);

      //verify that all parameters in the new bond contract are set correctly
      expect(await newBond.name()).to.equal(name);
      expect(await newBond.symbol()).to.equal(symbol);
      expect(await newBond.projectDescription()).to.equal(description);
      expect(await newBond.fundingGoal()).to.equal(fundingGoal);
      expect(await newBond.interestRate()).to.equal(interestRate);
      expect(await newBond.projectDuration()).to.equal(duration);
      expect(await newBond.municipality()).to.equal(municipality.address);
    });
  });

  //test suite for access control, ensuring only the admin can create projects
  describe("Access Control", function () {
    it("should REJECT project creation if called by a non-admin account", async function () {
      //expect the transaction to fail with the specific error message "Only admin"
      await expect(
        factory.connect(randomUser).createProject(
          "Unauthorized Project",
          "INVALID",
          "This should not be created.",
          ethers.parseEther("10"),
          500,
          12,
          municipality.address
        )
      ).to.be.revertedWith("Only admin");
    });

    it("should not allow the project count to be manipulated by a failed transaction", async function () {
      //attempt to create a project with a non-admin account, which should fail
      await expect(
        factory.connect(randomUser).createProject("x", "y", "z", 1, 1, 1, municipality.address)
      ).to.be.reverted;

      //verify that the project count remains 0 after the failed attempt
      expect(await factory.projectCount()).to.equal(0);
    });
  });
});