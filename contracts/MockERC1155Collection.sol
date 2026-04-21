// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import "@openzeppelin/contracts/token/common/ERC2981.sol";

contract MockERC1155Collection is ERC1155Supply, ERC2981, Ownable {
    string public name;
    string public symbol;

    string private _contractMetadataURI;
    mapping(uint256 tokenId => string) private _tokenUris;

    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseURI_,
        string memory contractMetadataURI_,
        address initialOwner_,
        address royaltyReceiver_,
        uint96 royaltyBps_,
        uint256[] memory tokenIds_,
        uint256[] memory amounts_,
        address[] memory recipients_,
        string[] memory tokenUris_
    ) ERC1155(baseURI_) Ownable(initialOwner_) {
        name = name_;
        symbol = symbol_;
        _contractMetadataURI = contractMetadataURI_;

        if (royaltyReceiver_ != address(0) && royaltyBps_ > 0) {
            _setDefaultRoyalty(royaltyReceiver_, royaltyBps_);
        }

        require(
            tokenIds_.length == amounts_.length &&
                amounts_.length == recipients_.length &&
                recipients_.length == tokenUris_.length,
            "Initial mint arrays must match"
        );

        for (uint256 i = 0; i < tokenIds_.length; i++) {
            _mint(recipients_[i], tokenIds_[i], amounts_[i], "");
            if (bytes(tokenUris_[i]).length > 0) {
                _tokenUris[tokenIds_[i]] = tokenUris_[i];
            }
        }
    }

    function mint(address to, uint256 tokenId, uint256 amount, bytes memory data) external onlyOwner {
        _mint(to, tokenId, amount, data);
    }

    function mintBatch(
        address to,
        uint256[] memory tokenIds,
        uint256[] memory amounts,
        bytes memory data
    ) external onlyOwner {
        _mintBatch(to, tokenIds, amounts, data);
    }

    function setURI(string memory newBaseURI) external onlyOwner {
        _setURI(newBaseURI);
    }

    function setTokenURI(uint256 tokenId, string memory tokenUri_) external onlyOwner {
        _tokenUris[tokenId] = tokenUri_;
    }

    function setContractURI(string memory newContractMetadataURI) external onlyOwner {
        _contractMetadataURI = newContractMetadataURI;
    }

    function setDefaultRoyalty(address receiver, uint96 feeNumerator) external onlyOwner {
        _setDefaultRoyalty(receiver, feeNumerator);
    }

    function clearDefaultRoyalty() external onlyOwner {
        _deleteDefaultRoyalty();
    }

    function contractURI() external view returns (string memory) {
        return _contractMetadataURI;
    }

    function uri(uint256 tokenId) public view override returns (string memory) {
        string memory tokenUri_ = _tokenUris[tokenId];

        if (bytes(tokenUri_).length > 0) {
            return tokenUri_;
        }

        return super.uri(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC1155, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}