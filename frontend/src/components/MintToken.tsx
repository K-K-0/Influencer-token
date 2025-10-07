import { useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Keypair, SystemProgram, Transaction } from "@solana/web3.js";
import {
    TOKEN_PROGRAM_ID,
    createInitializeMintInstruction,
    getMinimumBalanceForRentExemptMint,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
} from "@solana/spl-token";

const MINT_SIZE = 82;

export default function Token() {
    const { connection } = useConnection();
    const wallet = useWallet();

    const [name, setName] = useState("");
    const [symbol, setSymbol] = useState("");
    const [imageURL, setImageURL] = useState("");
    const [initialSupply, setInitialSupply] = useState("");

    const createToken = async () => {
        if (!wallet || !wallet.publicKey) {
            alert("Please connect your wallet.");
            return;
        }
        if (!name || !symbol || !imageURL || !initialSupply) {
            alert("Please fill in all fields.");
            return;
        }
        try {
            const mintKeypair = Keypair.generate();
            const lamports = await getMinimumBalanceForRentExemptMint(connection);
            const ata = await getAssociatedTokenAddress(
                mintKeypair.publicKey,
                wallet.publicKey
            );

            const tx = new Transaction().add(
                SystemProgram.createAccount({
                    fromPubkey: wallet.publicKey,
                    newAccountPubkey: mintKeypair.publicKey,
                    space: MINT_SIZE,
                    lamports,
                    programId: TOKEN_PROGRAM_ID,
                }),
                createInitializeMintInstruction(
                    mintKeypair.publicKey,
                    9,
                    wallet.publicKey,
                    wallet.publicKey
                ),
                createAssociatedTokenAccountInstruction(
                    wallet.publicKey,
                    ata,
                    wallet.publicKey,
                    mintKeypair.publicKey
                ),
                createMintToInstruction(
                    mintKeypair.publicKey,
                    ata,
                    wallet.publicKey,
                    Number(initialSupply) * 10 ** 9
                )
            );

            tx.feePayer = wallet.publicKey;
            tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
            tx.partialSign(mintKeypair);

            const sig = await wallet.sendTransaction(tx, connection);
            await connection.confirmTransaction(sig, "confirmed");
            alert(`✅ Token created! TX: ${sig}`);
        } catch (e) {
            console.error(e);
            alert("❌ Error creating token. Check console.");
        }
    };

    return (
        <div>
            <div>
                Token Name 
                <input type="text" placeholder="Token Name" onChange={(e) => setName(e.target.value)}/>
                Symbol
                <input type="text" placeholder="Symbol" onChange={(e) => setSymbol(e.target.value)}/>
                Image
                <input type="text" placeholder="Image" onChange={(e) => setImageURL(e.target.value)}/>
                Supply
                <input type="text" placeholder="Supply" onChange={(e) => setInitialSupply(e.target.value)}/>
                <div>
                    <button onClick={createToken}> Create Token</button>
                </div>
            </div>)
        </div>
    )
}