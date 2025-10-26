// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title RevenueBond
 * @author Aditya Ranjan
 * @notice An ERC20 token representing an investment in a municipal revenue bond.
 * @dev Manages the funding lifecycle, investment, and rules for a single project.
 */
contract RevenueBond is ERC20, ReentrancyGuard {
    /// @notice A short description of the project.
    string public projectDescription;
    /// @notice The funding target in wei.
    uint256 public fundingGoal;
    /// @notice The total amount of wei raised so far.
    uint256 public totalRaised;
    /// @notice Interest rate in basis points (e.g., 900 = 9%).
    uint256 public interestRate;
    /// @notice Project duration in months.
    uint256 public projectDuration;
    /// @notice Address of the municipality receiving funds.
    address public municipality;
    /// @notice The contract administrator address.
    address public admin;
    /// @notice Timestamp when the project was fully funded.
    uint256 public projectStartTime;

    /// @notice The minimum investment amount in wei.
    uint256 public constant MIN_INVESTMENT = 0.0001 ether;
    /// @notice Mapping of investor address to their total investment.
    mapping(address => uint256) public investmentAmount;
    /// @notice Total number of unique investors.
    uint256 public investorCount;

    /// @notice Mapping to manage addresses allowed for token transfers.
    mapping(address => bool) public isWhitelisted;

    /// @notice Total revenue distributed back to investors.
    uint256 public totalRevenueDistributed;

    /// @notice True if the project is active for investment.
    bool public isActive;
    /// @notice True once the funding goal is reached.
    bool public isFunded;
    /// @notice True once the project is marked as complete.
    bool public projectCompleted;

    /// @notice Emitted when a user invests.
    event Invested(address indexed investor, uint256 amount, uint256 tokens);
    /// @notice Emitted when the municipality distributes revenue.
    event RevenueDistributed(uint256 amount, uint256 timestamp);
    /// @notice Emitted when the funding goal is reached.
    event ProjectFunded(uint256 totalAmount);
    /// @notice Emitted when a user's whitelist status changes.
    event WhitelistUpdated(address indexed user, bool status);
    /// @notice Emitted when the project is marked as complete.
    event ProjectCompleted();

    /// @notice Restricts function access to the admin.
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    /// @notice Restricts function access to the municipality.
    modifier onlyMunicipality() {
        require(msg.sender == municipality, "Only municipality");
        _;
    }

    /**
     * @dev Initializes the bond with project-specific parameters.
     * @param _name The token's name.
     * @param _symbol The token's symbol.
     * @param _description A description of the project.
     * @param _fundingGoal The project's funding target in wei.
     * @param _interestRate The interest rate in basis points.
     * @param _duration The project's duration in months.
     * @param _municipality The municipality's address.
     */
    constructor(
        string memory _name,
        string memory _symbol,
        string memory _description,
        uint256 _fundingGoal,
        uint256 _interestRate,
        uint256 _duration,
        address _municipality
    ) ERC20(_name, _symbol) {
        projectDescription = _description;
        fundingGoal = _fundingGoal;
        interestRate = _interestRate;
        projectDuration = _duration;
        municipality = _municipality;
        admin = msg.sender;
        isActive = true;
    }

    /**
     * @notice Allows a user to invest ETH in the project.
     * @dev Mints ERC20 tokens 1:1 for the ETH invested and auto-whitelists new investors.
     */
    function invest() external payable nonReentrant {
        require(isActive, "Project not active");
        require(!isFunded, "Already funded");
        require(msg.value >= MIN_INVESTMENT, "Below minimum");
        require(totalRaised + msg.value <= fundingGoal, "Exceeds goal");

        if (investmentAmount[msg.sender] == 0) {
            investorCount++;
            isWhitelisted[msg.sender] = true;
            emit WhitelistUpdated(msg.sender, true);
        }

        investmentAmount[msg.sender] += msg.value;
        totalRaised += msg.value;

        _mint(msg.sender, msg.value);

        emit Invested(msg.sender, msg.value, msg.value);

        if (totalRaised >= fundingGoal) {
            isFunded = true;
            projectStartTime = block.timestamp;
            emit ProjectFunded(totalRaised);
        }
    }

    /**
     * @notice Calculates the expected returns for an investor.
     * @param investor The address of the investor.
     * @return The calculated expected return amount.
     */
    function calculateExpectedReturns(address investor) external view returns (uint256) {
        uint256 investment = balanceOf(investor);
        return (investment * interestRate) / 10000;
    }

    /**
     * @notice Gets key statistics about the project's funding status.
     * @return _totalRaised Total wei raised.
     * @return _fundingGoal The project's funding goal.
     * @return _investorCount Number of unique investors.
     * @return _interestRate The project's interest rate.
     * @return _isFunded True if the project is funded.
     * @return _isActive True if the project is active.
     */
    function getProjectStats() external view returns (
      uint256 _totalRaised,
      uint256 _fundingGoal,
      uint256 _investorCount,
      uint256 _interestRate,
      bool _isFunded,
      bool _isActive
    ) {
      return (
        totalRaised,
        fundingGoal,
        investorCount,
        interestRate,
        isFunded,
        isActive
      );
    }
    
    /**
     * @notice Gets key data for a specific investor.
     * @param investor The address of the investor to query.
     * @return tokenBalance The investor's token balance.
     * @return investmentValue The total wei invested by the user.
     * @return expectedReturns The investor's calculated returns.
     * @return whitelisted The investor's whitelist status.
     */
    function getInvestorData(address investor) external view returns(
      uint256 tokenBalance,
      uint256 investmentValue,
      uint256 expectedReturns,
      bool whitelisted
    ){
      tokenBalance = balanceOf(investor);
      investmentValue = investmentAmount[investor];
      expectedReturns = (tokenBalance * interestRate)/10000;
      whitelisted = isWhitelisted[investor];
      return (tokenBalance, investmentValue, expectedReturns, whitelisted);
    }
    
    /**
     * @notice Admin function to add a user to the whitelist.
     * @param user The user address to whitelist.
     */
    function addToWhitelist(address user) external onlyAdmin {
        isWhitelisted[user] = true;
        emit WhitelistUpdated(user, true);
    }

    /**
     * @notice Admin function to remove a user from the whitelist.
     * @param user The user address to remove from the whitelist.
     */
    function removeFromWhitelist(address user) external onlyAdmin {
        isWhitelisted[user] = false;
        emit WhitelistUpdated(user, false);
    }
    
    /**
     * @notice Admin function to whitelist multiple users at once.
     * @param users An array of user addresses to whitelist.
     */
    function batchWhitelist(address[] memory users) external onlyAdmin{
      for(uint i = 0; i < users.length; i++){
        isWhitelisted[users[i]] = true;
        emit WhitelistUpdated(users[i], true);
      }
    }

    /**
     * @dev Overrides ERC20 transfer to enforce a whitelist.
     */
    function _update(
        address from,
        address to,
        uint256 amount
    ) internal virtual override {
        if (from != address(0) && to != address(0)) {
            require(isWhitelisted[to], "Recipient not whitelisted");
        }
        super._update(from, to, amount);
    }

    /**
     * @notice Allows the municipality to withdraw all raised funds.
     * @dev Can only be called after the project is fully funded.
     */
    function withdrawFunds() external onlyMunicipality nonReentrant {
        require(isFunded, "Not funded");
        require(!projectCompleted, "Project already completed");
        payable(municipality).transfer(totalRaised);
    }

    /**
     * @notice Allows the municipality to distribute revenue.
     * @dev For hackathon purposes, this is a simple ETH transfer.
     */
    function distributeRevenue() external payable onlyMunicipality {
        require(msg.value > 0, "No revenue");
        totalRevenueDistributed += msg.value;
        emit RevenueDistributed(msg.value, block.timestamp);
    }

    /**
     * @notice Allows the municipality to mark the project as complete.
     * @dev Sets the project status to inactive and completed.
     */
    function completeProject() external onlyMunicipality {
        projectCompleted = true;
        isActive = false;
        emit ProjectCompleted();
    }

    /**
     * @notice Admin function to pause the investment period.
     */
    function pauseProject() external onlyAdmin {
        isActive = false;
    }

    /**
     * @notice Admin function to resume a paused investment period.
     */
    function resumeProject() external onlyAdmin {
        require(!projectCompleted, "Project is completed");
        isActive = true;
    }
}