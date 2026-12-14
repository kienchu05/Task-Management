// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TaskAuditContract {
    address public owner;

    struct AuditRecord {
        bytes32 dataHash;
        uint8 status;
        address updatedBy;
        uint64 timestamp;
        bool exists;
    }

    mapping(bytes16 => AuditRecord) private _latestAudits;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    event TaskAuditRecorded(
        bytes16 indexed taskId,
        bytes32 dataHash,
        uint8 status,
        address indexed actor,
        uint64 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only authorized relayer can record audit");
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "New owner is the zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function recordAudit(
        bytes16 taskId,
        bytes32 dataHash,
        uint8 status,
        address actor
    ) external onlyOwner {
        uint64 currentTime = uint64(block.timestamp);

        _latestAudits[taskId] = AuditRecord({
            dataHash: dataHash,
            status: status,
            updatedBy: actor,
            timestamp: currentTime,
            exists: true
        });

        emit TaskAuditRecorded(taskId, dataHash, status, actor, currentTime);
    }

    function getLatestAudit(bytes16 taskId) external view returns (
        bool exists,
        bytes32 dataHash,
        uint8 status,
        address updatedBy,
        uint64 timestamp
    ) {
        AuditRecord memory record = _latestAudits[taskId];
        return (
            record.exists,
            record.dataHash,
            record.status,
            record.updatedBy,
            record.timestamp
        );
    }
}