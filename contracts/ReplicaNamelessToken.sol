// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

interface INamelessTokenDataReplica {
    function tokenURI(uint256 tokenId) external view returns (string memory);

    function creatorOf(uint256 tokenId) external view returns (address);

    function getFeeRecipients(uint256 tokenId) external view returns (address[] memory);

    function getFeeBps(uint256 tokenId) external view returns (uint[] memory);
}

contract ReplicaNamelessToken is ERC721Enumerable, AccessControl, Ownable {
    using Strings for uint256;

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant REDEEMER_ROLE = keccak256("REDEEMER_ROLE");

    address public tokenDataContract;

    string private _contractMetadataURI;
    string private _baseTokenURI;

    mapping(uint256 tokenId => string) private _tokenUris;
    mapping(uint256 tokenId => address) private _creators;
    mapping(uint256 tokenId => address[]) private _feeRecipientsByToken;
    mapping(uint256 tokenId => uint[]) private _feeBpsByToken;
    mapping(uint256 tokenId => uint256) private _redeemedAt;
    mapping(uint256 tokenId => string) private _redeemMemo;

    event TokenRedeemed(uint256 indexed tokenId, uint256 timestamp, string memo);

    constructor(
        string memory name_,
        string memory symbol_,
        address tokenDataContract_,
        address initialOwner_,
        string memory contractMetadataURI_,
        string memory baseTokenURI_,
        address[] memory minters_,
        address[] memory redeemers_,
        address[] memory creators_,
        address[] memory recipients_,
        uint256[] memory tokenIds_,
        string[] memory tokenUris_,
        address[][] memory feeRecipients_,
        uint[][] memory feeBps_
    ) ERC721(name_, symbol_) Ownable(initialOwner_) {
        tokenDataContract = tokenDataContract_;
        _contractMetadataURI = contractMetadataURI_;
        _baseTokenURI = baseTokenURI_;

        _grantRole(DEFAULT_ADMIN_ROLE, initialOwner_);
        _grantRole(MINTER_ROLE, initialOwner_);
        _grantRole(REDEEMER_ROLE, initialOwner_);

        for (uint256 i = 0; i < minters_.length; i++) {
            _grantRole(MINTER_ROLE, minters_[i]);
        }

        for (uint256 i = 0; i < redeemers_.length; i++) {
            _grantRole(REDEEMER_ROLE, redeemers_[i]);
        }

        require(
            creators_.length == recipients_.length &&
                recipients_.length == tokenIds_.length &&
                tokenIds_.length == tokenUris_.length &&
                tokenUris_.length == feeRecipients_.length &&
                feeRecipients_.length == feeBps_.length,
            "Initial mint arrays must match"
        );

        for (uint256 i = 0; i < tokenIds_.length; i++) {
            _mintWithData(
                creators_[i],
                recipients_[i],
                tokenIds_[i],
                tokenUris_[i],
                feeRecipients_[i],
                feeBps_[i]
            );
        }
    }

    function mint(address recipient, uint256 tokenId) external onlyRole(MINTER_ROLE) {
        _mintWithData(address(0), recipient, tokenId, "", new address[](0), new uint[](0));
    }

    function mint(address creator, address recipient, uint256 tokenId) external onlyRole(MINTER_ROLE) {
        _mintWithData(creator, recipient, tokenId, "", new address[](0), new uint[](0));
    }

    function redeem(uint256 tokenId, uint256 timestamp, string memory memo) external onlyRole(REDEEMER_ROLE) {
        _requireOwned(tokenId);
        _redeemedAt[tokenId] = timestamp;
        _redeemMemo[tokenId] = memo;

        emit TokenRedeemed(tokenId, timestamp, memo);
    }

    function creatorOf(uint256 tokenId) public view returns (address) {
        _requireOwned(tokenId);

        if (_creators[tokenId] != address(0)) {
            return _creators[tokenId];
        }

        if (tokenDataContract != address(0)) {
            try INamelessTokenDataReplica(tokenDataContract).creatorOf(tokenId) returns (address creator) {
                return creator;
            } catch {}
        }

        return address(0);
    }

    function getFeeRecipients(uint256 tokenId) external view returns (address[] memory) {
        _requireOwned(tokenId);

        if (_feeRecipientsByToken[tokenId].length > 0) {
            return _feeRecipientsByToken[tokenId];
        }

        if (tokenDataContract != address(0)) {
            try INamelessTokenDataReplica(tokenDataContract).getFeeRecipients(tokenId) returns (
                address[] memory recipients
            ) {
                return recipients;
            } catch {}
        }

        return new address[](0);
    }

    function getFeeBps(uint256 tokenId) external view returns (uint[] memory) {
        _requireOwned(tokenId);

        if (_feeBpsByToken[tokenId].length > 0) {
            return _feeBpsByToken[tokenId];
        }

        if (tokenDataContract != address(0)) {
            try INamelessTokenDataReplica(tokenDataContract).getFeeBps(tokenId) returns (uint[] memory feeBps) {
                return feeBps;
            } catch {}
        }

        return new uint[](0);
    }

    function redeemedAt(uint256 tokenId) external view returns (uint256) {
        _requireOwned(tokenId);
        return _redeemedAt[tokenId];
    }

    function redeemMemo(uint256 tokenId) external view returns (string memory) {
        _requireOwned(tokenId);
        return _redeemMemo[tokenId];
    }

    function contractURI() external view returns (string memory) {
        return _contractMetadataURI;
    }

    function transferLegacyOwnership(address newOwner) external onlyOwner {
        transferOwnership(newOwner);
        _grantRole(DEFAULT_ADMIN_ROLE, newOwner);
        _grantRole(MINTER_ROLE, newOwner);
        _grantRole(REDEEMER_ROLE, newOwner);
    }

    function setContractURI(string memory newContractMetadataURI) external onlyOwner {
        _contractMetadataURI = newContractMetadataURI;
    }

    function setBaseTokenURI(string memory newBaseTokenURI) external onlyOwner {
        _baseTokenURI = newBaseTokenURI;
    }

    function setTokenDataContract(address newTokenDataContract) external onlyOwner {
        tokenDataContract = newTokenDataContract;
    }

    function setTokenData(
        uint256 tokenId,
        address creator,
        string memory tokenUri,
        address[] memory feeRecipients,
        uint[] memory feeBps
    ) external onlyOwner {
        _requireOwned(tokenId);
        _storeTokenData(tokenId, creator, tokenUri, feeRecipients, feeBps);
    }

    function mintBatchWithData(
        address[] memory creators,
        address[] memory recipients,
        uint256[] memory tokenIds,
        string[] memory tokenUris,
        address[][] memory feeRecipients,
        uint256[][] memory feeBps
    ) external onlyOwner {
        require(
            creators.length == recipients.length &&
                recipients.length == tokenIds.length &&
                tokenIds.length == tokenUris.length &&
                tokenUris.length == feeRecipients.length &&
                feeRecipients.length == feeBps.length,
            "Batch mint arrays must match"
        );

        for (uint256 i = 0; i < tokenIds.length; i++) {
            _mintWithData(
                creators[i],
                recipients[i],
                tokenIds[i],
                tokenUris[i],
                feeRecipients[i],
                feeBps[i]
            );
        }
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);

        string memory localTokenURI = _tokenUris[tokenId];
        if (bytes(localTokenURI).length > 0) {
            if (bytes(_baseTokenURI).length > 0 && !_isAbsoluteURI(localTokenURI)) {
                return string.concat(_baseTokenURI, localTokenURI);
            }

            return localTokenURI;
        }

        if (tokenDataContract != address(0)) {
            try INamelessTokenDataReplica(tokenDataContract).tokenURI(tokenId) returns (string memory dataTokenURI) {
                return dataTokenURI;
            } catch {}
        }

        if (bytes(_baseTokenURI).length == 0) {
            return "";
        }

        return string.concat(_baseTokenURI, tokenId.toString());
    }

    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721Enumerable, AccessControl) returns (bool) {
        return super.supportsInterface(interfaceId);
    }

    function _mintWithData(
        address creator,
        address recipient,
        uint256 tokenId,
        string memory tokenUri,
        address[] memory feeRecipients,
        uint[] memory feeBps
    ) internal {
        _safeMint(recipient, tokenId);
        _storeTokenData(tokenId, creator, tokenUri, feeRecipients, feeBps);
    }

    function _storeTokenData(
        uint256 tokenId,
        address creator,
        string memory tokenUri,
        address[] memory feeRecipients,
        uint[] memory feeBps
    ) internal {
        require(feeRecipients.length == feeBps.length, "Fee arrays must match");

        _creators[tokenId] = creator;
        _tokenUris[tokenId] = tokenUri;
        _feeRecipientsByToken[tokenId] = feeRecipients;
        _feeBpsByToken[tokenId] = feeBps;
    }

    function _isAbsoluteURI(string memory value) internal pure returns (bool) {
        bytes memory raw = bytes(value);

        if (raw.length < 7) {
            return false;
        }

        return
            (raw[0] == bytes1("h") && raw[1] == bytes1("t") && raw[2] == bytes1("t") && raw[3] == bytes1("p")) ||
            (raw[0] == bytes1("i") && raw[1] == bytes1("p") && raw[2] == bytes1("f") && raw[3] == bytes1("s"));
    }
}