// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Royalty.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

contract MockERC721Collection is ERC721URIStorage, ERC721Royalty, Ownable {
    string private _contractMetadataURI;
    string private _baseTokenURI;

    constructor(
        string memory name_,
        string memory symbol_,
        string memory contractMetadataURI_,
        string memory baseTokenURI_,
        address initialOwner_,
        address royaltyReceiver_,
        uint96 royaltyBps_,
        address[] memory recipients_,
        uint256[] memory tokenIds_,
        string[] memory tokenUris_
    ) ERC721(name_, symbol_) Ownable(initialOwner_) {
        _contractMetadataURI = contractMetadataURI_;
        _baseTokenURI = baseTokenURI_;

        if (royaltyReceiver_ != address(0) && royaltyBps_ > 0) {
            _setDefaultRoyalty(royaltyReceiver_, royaltyBps_);
        }

        require(
            recipients_.length == tokenIds_.length && tokenIds_.length == tokenUris_.length,
            "Initial mint arrays must match"
        );

        for (uint256 i = 0; i < tokenIds_.length; i++) {
            _safeMint(recipients_[i], tokenIds_[i]);
            if (bytes(tokenUris_[i]).length > 0) {
                _setTokenURI(tokenIds_[i], tokenUris_[i]);
            }
        }
    }

    function mint(address to, uint256 tokenId, string memory tokenUri_) external onlyOwner {
        _safeMint(to, tokenId);
        if (bytes(tokenUri_).length > 0) {
            _setTokenURI(tokenId, tokenUri_);
        }
    }

    function setBaseTokenURI(string memory newBaseTokenURI) external onlyOwner {
        _baseTokenURI = newBaseTokenURI;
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

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721URIStorage, ERC721Royalty) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}