// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QuoteSeal
/// @notice Seals the SHA-256 fingerprint of a trade document (quotation, proforma
///         invoice, inspection report) on QoreChain. On QoreChain an EVM account can
///         only send this call inside an authorisation window that was opened with a
///         hybrid secp256k1 + ML-DSA-87 signature, so a stolen classical key alone
///         cannot forge a seal.
contract QuoteSeal {
    struct Seal {
        address sealer;
        uint64 sealedAt;
        string ref;
    }

    mapping(bytes32 => Seal) private seals;
    mapping(address => uint256) public sealCount;

    event Sealed(bytes32 indexed docHash, address indexed sealer, string ref, uint64 sealedAt);

    error AlreadySealed(bytes32 docHash, address sealer);
    error EmptyHash();
    error RefTooLong();

    function seal(bytes32 docHash, string calldata ref) external {
        if (docHash == bytes32(0)) revert EmptyHash();
        if (bytes(ref).length > 64) revert RefTooLong();
        Seal storage s = seals[docHash];
        if (s.sealer != address(0)) revert AlreadySealed(docHash, s.sealer);
        uint64 nowTs = uint64(block.timestamp);
        seals[docHash] = Seal(msg.sender, nowTs, ref);
        sealCount[msg.sender] += 1;
        emit Sealed(docHash, msg.sender, ref, nowTs);
    }

    /// @return sealer zero address when the document was never sealed
    function verify(bytes32 docHash) external view returns (address sealer, uint64 sealedAt, string memory ref) {
        Seal storage s = seals[docHash];
        return (s.sealer, s.sealedAt, s.ref);
    }
}
