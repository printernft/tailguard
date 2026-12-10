# Tailguard

**A pocket bodyguard for long-tail Solana tokens.** Scan or paste any token before you buy and get a plain-language read in seconds. Guard what you hold, and your phone buzzes the moment liquidity gets pulled or the price caves, with a one-tap exit to USDC from the alert.

Built for the Long Tail hackathon (Coingecko API x Superteam), Seeker Mobile Apps track.

**Install:** [download the latest APK](https://github.com/printernft/tailguard/releases/latest/download/tailguard.apk) (Seeker, any Android phone, or an emulator with the Solana Mobile Fake Wallet).

| Alert to Danger read | Could you get out? | Guard, signed in | Check |
|---|---|---|---|
| ![A guard alert opens the token: Danger, with the reasons](docs/1-alert-danger.png) | ![Live Jupiter sell quote for a $500 exit](docs/2-exit-quote.png) | ![Wallet verified with Sign In With Solana, guarded tokens with alerts](docs/3-guard-verified.png) | ![Check screen with trending Solana tokens](docs/4-check.png) |

Screenshots are from the release APK on an Android emulator with live Coingecko API data. The ERIC alert above fired on its own six minutes after the token was guarded.

## Why it only makes sense on a phone

- **Camera:** point it at a token QR code and get the check.
- **Clipboard:** copy a contract address in Telegram or X, switch to Tailguard, and it offers to check it right away.
- **Push alerts:** guarded tokens are checked every minute while the app is open and about every 15 minutes in the background. A rug or a dump becomes a notification, not something you find out tomorrow.
- **One tap from alert to exit:** the notification opens your position with a live Jupiter quote and an exit button. Your wallet signs over Mobile Wallet Adapter.
- **Haptics:** the phone buzzes differently for Danger, Caution and Clear.

## What it does

1. **Check:** for any Solana token, Tailguard reads the contract, pools and holders and returns Danger, Caution or Clear with the reasons:
   - Can the creator still mint more or freeze your tokens?
   - How much liquidity is there, and how much could you sell before the price moves 2%?
   - How concentrated are holders, and how much does the developer hold?
   - How old is the oldest pool? Is it dumping right now? Are sellers outnumbering buyers?
   - Coingecko's GT Score.
2. **Could you get out?** Pick $100, $500 or $2,000 and get a live sell quote from Jupiter: the USDC you would get and the price impact.
3. **Guard:** guard any token, or connect your wallet, sign in with Solana, and guard everything you hold in one tap. Choose your alert limits: liquidity down 20/30/50%, price down 15/25/40%.
4. **Exit:** from an alert or the token page, sell 25, 50 or 100% to USDC. Jupiter builds the swap and your wallet signs it.

The Danger, Caution and Clear labels, the findings and the "sellable now" estimate are Tailguard's own reading of the data, not Coingecko fields. Not financial advice.

## How Coingecko API is used

Coingecko onchain data drives every screen. All calls go through the Tailguard proxy, so no key ships in the APK.

| Screen | Endpoint | Used for |
|---|---|---|
| Token check | `/onchain/networks/solana/tokens/{address}/info` | Mint and freeze authority, honeypot flag, GT Score, holder count and top-10 share, developer holdings, logo |
| Token check | `/onchain/networks/solana/tokens/{address}` | Price, market cap, total liquidity across pools, 24h volume |
| Token check | `/onchain/networks/solana/tokens/{address}/pools` | Pool age, 1h and 24h price change, buyers vs sellers, per-pool liquidity |
| Check tab | `/onchain/networks/solana/trending_pools` | Trending tokens this hour |
| Guard tab | `/onchain/wallets/{owner}/balances?networks=solana` | The connected wallet's holdings, already priced, with pool liquidity |
| Guard alerts | `/onchain/simple/networks/solana/token_price/{addresses}` | Price and total liquidity for up to 30 guarded tokens per call, polled for alerts |

Every screen that shows Coingecko data carries "Data by CoinGecko API".

## How Solana Mobile is used

- **Mobile Wallet Adapter** (via `@wallet-ui/react-native-kit`):
  - connect the wallet;
  - **Sign In With Solana** to prove the wallet is yours (no transaction, no fee) before Tailguard guards everything it holds;
  - sign and send the Jupiter exit transaction to USDC.
- **Seeker features:** shows the wallet's `.skr` domain, and a "Seeker verified" badge for holders of the Seeker Genesis Token. Genesis holders can guard unlimited tokens; other wallets guard up to 10.
- **Mainnet:** token data, holdings and exits are all mainnet.

Built from the official `expo-kit-wallet` template (`npx solana-mobile@latest create`). Native Android app on Expo and React Native, not a wrapped web app.

## Run it

You need Node 20+, JDK 17+ and the Android SDK.

```bash
npm install
cp env.example .env          # add COINGECKO_API_KEY (the free Long Tail Analyst key works)
npm run proxy                # http://localhost:8787 (the emulator reaches it at http://10.0.2.2:8787)
npm run android              # builds the dev client and installs it on the emulator or a USB phone
```

Test the wallet flow on an emulator with the Solana Mobile Fake Wallet: `npx solana-mobile device install fakewallet`.

### Deploy the proxy

```bash
cd proxy
npx wrangler secret put COINGECKO_API_KEY
npx wrangler deploy
```

Then set `EXPO_PUBLIC_PROXY_URL` to the Worker URL before building the release APK. The proxy only forwards the GET paths listed in `proxy/worker.mjs`, adds the key on the server and caches answers for 15 to 300 seconds.

### Tests

```bash
npm test     # the token read and the link parser, offline, against recorded Coingecko responses in fixtures/
```

## Built from Dec 1

Everything in `src/features/guard/`, `src/app/` (except settings), `proxy/`, `test/` and `scripts/` was written during the hackathon. The wallet, cluster, settings and shell code come from the official `expo-kit-wallet` template.

## Project layout

```
src/app/(tabs)/index.tsx    Check: scan, paste, clipboard, recent checks, trending
src/app/(tabs)/guard.tsx    Guard: wallet, holdings, guarded tokens, alert limits
src/app/token/[address].tsx Token check, live exit quote, exit, guard button
src/app/scan.tsx            QR scanner
src/features/guard/         verdict, Coingecko client, Jupiter, alerts, storage
proxy/                      Cloudflare Worker that holds the Coingecko key
```

## License

Apache 2.0 (from the template).
