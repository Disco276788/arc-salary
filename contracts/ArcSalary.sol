// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcSalary {
    struct Payroll { address employer; string name; uint256 totalBudget; uint256 paidOut; bool active; uint256 createdAt; }
    struct Employee { address wallet; string name; uint256 salary; uint256 lastPaid; bool active; }
    Payroll[] public payrolls;
    mapping(uint256 => Employee[]) public employees;
    mapping(uint256 => mapping(address => uint256)) public employeeIndex;
    event PayrollCreated(uint256 indexed id, address employer, string name);
    event EmployeeAdded(uint256 indexed payrollId, address wallet, uint256 salary);
    event BatchPaid(uint256 indexed payrollId, uint256 count, uint256 total);

    function createPayroll(string calldata name) external payable {
        payrolls.push(Payroll(msg.sender, name, msg.value, 0, true, block.timestamp));
        emit PayrollCreated(payrolls.length - 1, msg.sender, name);
    }
    function deposit(uint256 id) external payable {
        require(payrolls[id].employer == msg.sender, "Not employer");
        payrolls[id].totalBudget += msg.value;
    }
    function addEmployee(uint256 id, address wallet, string calldata name, uint256 salary) external {
        require(payrolls[id].employer == msg.sender && employeeIndex[id][wallet] == 0, "Invalid");
        employees[id].push(Employee(wallet, name, salary, 0, true));
        employeeIndex[id][wallet] = employees[id].length;
        emit EmployeeAdded(id, wallet, salary);
    }
    function payAll(uint256 id) external {
        Payroll storage p = payrolls[id];
        require(msg.sender == p.employer, "Not employer");
        Employee[] storage emps = employees[id];
        uint256 total = 0;
        for (uint256 i = 0; i < emps.length; i++) if (emps[i].active) total += emps[i].salary;
        require(address(this).balance >= total, "Insufficient funds");
        uint256 count = 0;
        for (uint256 i = 0; i < emps.length; i++) {
            if (!emps[i].active) continue;
            emps[i].lastPaid = block.timestamp;
            (bool ok,) = payable(emps[i].wallet).call{value: emps[i].salary}("");
            require(ok, "Transfer failed");
            count++;
        }
        p.paidOut += total;
        emit BatchPaid(id, count, total);
    }
    function getPayroll(uint256 id) external view returns (Payroll memory) { return payrolls[id]; }
    function getEmployees(uint256 id) external view returns (Employee[] memory) { return employees[id]; }
    function contractBalance() external view returns (uint256) { return address(this).balance; }
    function totalPayrolls() external view returns (uint256) { return payrolls.length; }
    receive() external payable {}
}
