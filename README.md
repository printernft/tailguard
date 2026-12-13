# Tailguard

**If I sold $2,000 of this token, how much would I get back?**

I built Tailguard for the moment a Solana token lands in a group chat. Share the link to Tailguard on Android to check the pools, see the warning signs and compare three live Jupiter quotes. Tap **Guard** to get alerts when price or liquidity drops.

[Download build 11 for Android](https://github.com/printernft/tailguard/releases/download/build-11/tailguard.apk) · [Test the wallet flow](#try-it-on-android) · [Demo guide](PITCH.md)

**Hackathon build. Use a test wallet only.** Checks and quotes work without a wallet. No deposit or swap is needed.

## What a $2,000 exit looked like

On ZK256, Jupiter estimated **1.2% price impact at $100** and **10.6% at $2,000**. The larger quote returned 1,789.29 USDC. A $2,000 quote for wrapped SOL returned 1,995.19 USDC. That's the difference I wanted to see before buying.

<p>
  <a href="docs/zk256.png"><img width="324" src="docs/zk256.png" alt="ZK256 quotes showing price impact increasing from 1.2% to 10.6%"></a>
  <a href="docs/sol.png"><img width="324" src="docs/sol.png" alt="Wrapped SOL with three Jupiter quotes and a holder concentration warning"></a>
</p>

These are snapshots from build 11 on an Android emulator. No trades were sent. Market data by [CoinGecko API](https://www.coingecko.com/en/api). Quotes by Jupiter. Prices, routes and available liquidity change.

## Try it on Android

1. **Check a token.** Install the APK on a Seeker, a compatible Android phone or an x86_64 emulator. Open a trending token, paste a mint, or share a token link from another app. For a repeatable example, share [this wrapped SOL link](https://solscan.io/token/So11111111111111111111111111111111111111112) to Tailguard.
2. **Watch it.** Tap **Guard** on the token and allow notifications. Open the shield tab and tap **Check all now**. The default thresholds are a 30% liquidity drop or a 25% price drop. You can change them on the same tab.
3. **Connect and sign.** On a test emulator with [Solana Mobile Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases) installed, tap **Connect wallet**, then **Sign in with Solana**. The second request signs a message. Look for **Verified with Sign In With Solana** back in Tailguard. An empty test wallet works.
4. **Return from an alert.** If a threshold is crossed, tapping the notification opens that token. You can review the alert and fresh quotes without selling.

<p>
  <a href="docs/check.png"><img width="324" src="docs/check.png" alt="Check screen with paste, Android sharing and trending tokens"></a>
  <a href="docs/guard.png"><img width="324" src="docs/guard.png" alt="One guarded token, alert thresholds and successful sign-in with Fake Wallet"></a>
</p>

**Test setup.** Build 11 uses the template debug certificate and a GitHub identity URL. Fake Wallet displayed “Verification failed” for the app identity in testing. The separate wallet sign-in message succeeded. Use only a disposable test account with no funds. If you use [Mock MWA Wallet](https://github.com/solana-mobile/mock-mwa-wallet) instead, set an emulator screen lock and tap **Authenticate** in the wallet before connecting.

## How CoinGecko API is used

The Android app requests Solana market data through a [Cloudflare Worker](proxy/worker.mjs). The Worker checks the requested path and parameters, adds the API key on the server and caches successful responses. The app only needs the proxy URL.

| In the app | CoinGecko onchain data |
| --- | --- |
| Check | Trending pools and token metadata for the list and logos |
| Token report | Token info, price, pool reserves, age, trading activity, holder distribution and GT Score |
| Guard | Wallet balances and token images, plus a batched price and liquidity check for up to 30 mints per request |

[Tailguard's rules](src/features/guard/verdict.ts) turn the available data into Danger, Caution or Clear and explain why. Clear means the checks found no red flags in the data available. There is no guarantee of safety or liquidity. [Jupiter](src/features/guard/jupiter.ts) supplies the separate $100, $500 and $2,000 sell quotes when routes are available.

## How Solana Mobile is used

- **Android sharing** opens a token check from a link or mint in another app. Recent checks and guard settings stay on the phone.
- **Mobile Wallet Adapter** connects the account and handles Sign In With Solana. After sign-in, **Guard all** is available for eligible holdings. The app skips native SOL, supported stablecoins, positions under $1 and tokens already guarded.
- **Seeker** accounts with a detected Genesis Token have no guard cap. Other accounts can watch up to ten tokens. Tailguard also looks up the wallet's .skr name.
- **Alerts** run on the phone. Tailguard checks every minute while active and requests background checks at a minimum interval of 15 minutes. Android controls the actual timing. Each alert resets the baseline and starts a 30-minute cooldown for that token.
- **Swaps** use mainnet. For a held token the app can request a Jupiter swap into USDC. The wallet must approve it separately. Leave swaps out of the demo.

## Run from source

Use Node.js 22.18+ on the 22.x line, JDK 21 and the Android SDK. The prebuilt APK already points at the hosted proxy.

```sh
npm ci
cp .env.example .env
npm test
npx tsc --noEmit
```

For local development, add a CoinGecko Pro API key with onchain access to `COINGECKO_API_KEY` in `.env`. Keep that file private. Only the proxy reads the secret. The Android emulator uses `EXPO_PUBLIC_PROXY_URL=http://10.0.2.2:8787`. For a physical phone, use an HTTPS proxy it can reach.

In one terminal run `npm run proxy`. In another, run `npm run android`. The [release workflow](.github/workflows/android.yml) uses the public proxy URL for both arm64 and x86_64. For a hosted deployment, store the key as a Worker secret and set the GitHub Actions variable `PROXY_URL` to the deployed Worker URL.

## Built from December 1

I started from Solana Mobile's `expo-kit-wallet` template for the [Long Tail Seeker Mobile Apps track](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data/). The template supplied the wallet and cluster scaffolding. During the hackathon I built the share and paste flow, token checks, quote comparison, local watchlist, alert logic, notification deep links, Seeker features, CoinGecko proxy and [fixture tests](test/guard.test.mts).

[Apache 2.0 license](LICENSE)
