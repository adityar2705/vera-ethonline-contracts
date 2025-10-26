// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "./RevenueBond.sol";

//ProjectFactory deployed to: 0x5a53fB9862021a8e6468fa47CF6a49cA858C8C87

/**
 * @title ProjectFactory
 * @author Aditya Ranjan
 * @notice Creates and manages RevenueBond projects.
 * @dev Admin-controlled factory for deploying and tracking RevenueBond contracts.
 */
contract ProjectFactory{
    /// @notice Array of all created project addresses.
    address[] public allProjects;
    
    /// @notice Mapping to verify if a contract is a valid project.
    mapping(address => bool) public isValidProject;
    
    /// @notice The administrator address.
    address public admin;

    /// @notice Total number of created projects.
    uint256 public projectCount;

    /**
     * @notice Emitted when a new project is created.
     * @param projectAddress Address of the new RevenueBond contract.
     * @param name Name of the new project.
     * @param symbol Token symbol for the new project.
     * @param fundingGoal The project's funding target.
     * @param interestRate The project's interest rate (in basis points).
     */
    event ProjectCreated(
        address indexed projectAddress,
        string name,
        string symbol,
        uint256 fundingGoal,
        uint256 interestRate
    );

    /**
     * @dev Sets the contract deployer as the admin.
     */
    constructor(){
        admin = msg.sender;
    }

    /**
     * @notice Admin-only function to create a new RevenueBond project.
     * @dev Deploys a RevenueBond, stores its address, and emits a ProjectCreated event.
     * @param name The project's name.
     * @param symbol The project's token symbol.
     * @param description A short description of the project.
     * @param fundingGoal The funding goal in wei.
     * @param interestRate Interest rate in basis points (e.g., 900 = 9%).
     * @param duration Project duration in months.
     * @param municipality The municipality's address.
     * @return projectAddress Address of the new project contract.
     */
    function createProject(
        string memory name,
        string memory symbol,
        string memory description,
        uint256 fundingGoal,
        uint256 interestRate,
        uint256 duration,
        address municipality
    ) external returns(address){
        require(msg.sender == admin, "Only admin");

        //create a new revenue bond ERC-20 token for this project
        RevenueBond newProject = new RevenueBond(
            name,
            symbol,
            description,
            fundingGoal,
            interestRate,
            duration,
            municipality
        );  

        address projectAddress = address(newProject);
        allProjects.push(projectAddress);
        isValidProject[projectAddress] = true;
        projectCount++;

        emit ProjectCreated(projectAddress, name, symbol, fundingGoal, interestRate);
        
        return projectAddress;
    }

    /**
     * @notice Gets all created project addresses.
     * @return An array of all project addresses.
     */
    function getAllProjects() external view returns (address[] memory) {
        return allProjects;
    }

    /**
     * @notice Gets the total number of created projects.
     * @return The total count of projects.
     */
    function getProjectCount() external view returns (uint256) {
        return projectCount;
    }

}