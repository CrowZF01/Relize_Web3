# Relize

**Crowdfunding where nobody holds the money, not even us.**

Gifts wait in a smart contract. The organiser gets them in three stages (20%, 30%, 50%) and has to show photos or a video before each new stage. A donor who is not convinced takes back what is still locked, alone, without a vote and without asking anyone.

![The Relize home page: two hands of light holding a 3D Earth](app/opengraph-image.jpg)

> Relize runs on **Sepolia**, a test network. The coins are free and worth nothing. Please do not use it with real money.

| | |
|---|---|
| Live site | [relize-web3.vercel.app](https://relize-web3.vercel.app) |
| Contract | [`0xc6B61B8229AC13DD19cC7fD7b33Ac5beC884Cbbc`](https://eth-sepolia.blockscout.com/address/0xc6B61B8229AC13DD19cC7fD7b33Ac5beC884Cbbc?tab=contract) (source verified) |
| Source | [`kontrak/RelizeV3.sol`](kontrak/RelizeV3.sol) |
| Built with | Solidity, Next.js 16, React 19, Three.js, viem, IPFS (Pinata) |

## The problem

When you give online, you rarely see where the money waits, who can reach it, or whether it did any good. If it goes wrong, it is already gone.

Relize answers that with one idea: **the rules hold the money, and proof opens it.**

## How a gift travels

```mermaid
flowchart LR
  A[Donor gives] --> B[(Locked in the contract)]
  B -->|Goal reached| C[Stage 1: 20%]
  C -->|Proof + review time| D[Stage 2: 30%]
  D -->|Proof + review time| E[Stage 3: 50%]
  B -->|Goal missed| F[Donor takes back 100%]
  C -->|Not convinced| G[Donor takes back 80%]
  D -->|Not convinced| H[Donor takes back 50%]
```

![The same story in 3D: a hand of light sends a heart to a glass house on the Moon, closed with a padlock](docs/journey.webp)

| If this happens | Then |
|---|---|
| The goal is missed | Every donor can take back everything after the end date |
| The organiser never takes stage 1 | Donors can take everything back 30 days after the end date |
| No proof arrives | No new stage opens, and donors can take back the rest after 60 days |
| The proof is not convincing | Donors can take back the locked part from the moment the proof arrives until the next stage is taken |
| More than half of the gifts are taken back | The project stops. No new stage opens, and everyone who stayed can take back the locked part |
| The organiser cancels | Donors can take back the locked part right away |

There is no admin key. Nobody can pause the contract, change a goal, or open the box, and that includes the person who deployed it.

## Things to try

- **Try to cheat.** The home page lets you attack the contract with four tricks. The refusals are real answers from the contract, through a free simulated call. Changing the goal is the exception: there is no function for that at all.
- **Check a gift.** Paste a transaction number and see whether it really was a gift to Relize.
- **Check the proof.** Every photo and video has its fingerprint in the contract. Your browser compares them again each time.
- **Give, and take it back.** With a wallet and free test ETH you can walk through both endings.

![The last part of the home page: an astronaut made of light stands on the Moon and looks at the Earth](docs/moon.webp)

## What is stored where, and why

| Data | Place | Reason |
|---|---|---|
| Money, goals, dates, stages, refunds | Contract | These are the rules nobody should be able to change |
| Fingerprint of each story and each proof | Contract | Shows later whether a file was swapped |
| Photos, videos, stories of new projects | IPFS | Too big for a blockchain. The address of a file is made from its content |
| Which projects appear on this site | [`data/disetujui.json`](data/disetujui.json) | A person reads each story first. This does not affect the contract |
| Suggestions from visitors | Private files on Pinata | They are nobody else's business |

There is no database in this flow. The browser and the server read the contract directly.

## How the contract grew

| Version | What changed | Why |
|---|---|---|
| [V1](https://eth-sepolia.blockscout.com/address/0x899FF9C0BdE5b86da087602Bdd3b906a75fDb14e?tab=contract) | All of the money goes out when the goal is reached | The first try. After that moment a donor had no say left |
| [V2](https://eth-sepolia.blockscout.com/address/0xC1b22104300115eA5E45A76a6d5A01fF0324E112?tab=contract) | Three stages, proof, and refunds of the locked part | Trust is earned step by step |
| [V3](https://eth-sepolia.blockscout.com/address/0xc6B61B8229AC13DD19cC7fD7b33Ac5beC884Cbbc?tab=contract) | The project stops when more than half of the gifts leave | In V2 a project with too little money kept going, and the donors who stayed paid for work that could not be finished |

## Limits

- Someone who gave more than half can stop a project alone. They only get their own locked part back, and so does everyone else.

- The contract cannot tell whether a photo is honest. Donors have to judge that.
- A stage that was paid cannot come back, so a dishonest organiser can leave with the first 20%.
- The identity of an organiser is not checked.
- The review time is one hour, to make testing practical. Real use would need days.
- The contract has had no outside audit. Before it was deployed, 65 checks passed on a local Hardhat chain, including re-entrancy attempts and 1,440 random steps. Those scripts are not in this repository yet.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/CrowZF01/Relize_Web3.git
cd Relize_Web3
npm install
npm run dev
```

Open `http://localhost:3000`. Reading, giving, and taking back all work without any setup.

Uploads (new projects, proof, suggestions) need a free [Pinata](https://app.pinata.cloud) account. Copy `.env.example` to `.env.local` and fill in:

| Variable | What it is |
|---|---|
| `PINATA_JWT` | API key with **Files: Write**. Secret, used only on the server |
| `NEXT_PUBLIC_GERBANG_IPFS` | Your Pinata gateway address |

Leave the two Supabase variables empty. They switch on an older version with bank transfers, from before the contract existed.

<details>
<summary>Putting it on Vercel</summary>

Import the repository, add the two Pinata variables under **Environment Variables**, and deploy. After changing a variable, redeploy.

</details>

<details>
<summary>Approving a new project</summary>

Anyone can start a project, but it stays hidden until it is approved:

1. Open `/saya` with the wallet that runs the site and look under **Waiting for your check**.
2. Read the story. If it is fine, add its number to `data/disetujui.json`, for example `[3, 5]`.
3. Commit and push.

</details>

## Find your way around

Names in the code are Indonesian. The website is English.

| Folder | Content |
|---|---|
| `app/` | Pages and server routes. `app/unggah` hands out one-time upload addresses, `app/saran` receives suggestions |
| `komponen/` | Interface parts |
| `kontrak/` | `RelizeV3.sol` is live, and the two versions before it are kept |
| `lib/rantai.js`, `lib/dompetInti.js` | Reading the contract, and sending transactions from the visitor's wallet |
| `lib/ipfs.js` | Fingerprints and IPFS addresses |
| `lib/tiga/` | The 3D Earth and the 3D gift story |
| `gaya/` | CSS for each part of the site |
| `supabase/` | The older version with bank transfers, switched off |

The heavy parts adapt to the device: the sky is drawn at a quarter of the size, animations stop when they are off screen, and the footer has a button that turns them all off.

## Who made it

Felix Benedictus Setiawan ([@CrowZF01](https://github.com/CrowZF01)), Informatics student in Yogyakarta, Indonesia. Relize started as a PHP and MySQL website, a team project with Arvin and Devon, and was rebuilt around a contract.

## Credits

- Earth images: NASA Blue Marble and [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0). Details in [`public/bumi/CREDITS.txt`](public/bumi/CREDITS.txt)
- Sample photos: photographers on Unsplash, listed in [`public/contoh/CREDITS.txt`](public/contoh/CREDITS.txt)
- Typefaces: Unbounded and Plus Jakarta Sans (SIL Open Font License)

Projects marked **Sample** are made up.
