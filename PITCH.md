# Tailguard: pitch and demo script

**One line:** Tailguard is a pocket bodyguard for long-tail Solana tokens: check any token before you buy, and get buzzed with a one-tap exit the moment liquidity gets pulled.

**Who it's for:** anyone who buys small Solana tokens from a Telegram call or an X post, on their phone, in the next ten seconds.

**Why a phone:** the risky buy happens on the phone, so the check and the escape have to live there too: camera, clipboard, push alerts, haptics and the wallet in your pocket.

## Demo video (target 2:30, hard cap 3:00)

Record on a Seeker if possible (shows the `.skr` name and the Seeker verified badge). Otherwise an emulator with Fake Wallet. Screen record at 1080p, no music with lyrics.

| Time | Screen | Say (or caption) |
|---|---|---|
| 0:00 | Telegram or X post with a contract address. Long-press, Copy. | "Someone in a group chat says ape this. Before I do..." |
| 0:08 | Open Tailguard. The "Check the token you copied" card is waiting. Tap it. | "Tailguard sees what I copied." |
| 0:15 | Token check loads: red Danger pill, phone buzzes. Scroll the findings. | "Mint authority still on, $3K of liquidity, pool is 20 minutes old, down 60% this hour. Walk away." |
| 0:35 | Back. Tap Scan a token QR, scan a QR of a real token (BONK). Green or amber result. | "Scan any QR. This one's different: mint and freeze off, a million in liquidity, spread holders." |
| 0:55 | Stats grid: Sellable now. Tap Sell $2,000 under Could you get out? | "The number that matters: how much can I actually sell? Live Jupiter quote: $2,000 out at 0.3% impact." |
| 1:15 | Tap Guard this token. | "Guard it." |
| 1:20 | Guard tab: Connect wallet, wallet approves over Mobile Wallet Adapter. Seeker verified badge and .skr name show. | "Connect my Seeker wallet. My holdings come in priced, with pool liquidity for each." |
| 1:40 | Tap Guard all. Set liquidity drop 30%, price drop 25%. | "Guard everything I hold. Tell me when liquidity drops 30% or price drops 25%." |
| 1:55 | Lock the phone. A Tailguard notification arrives: "Liquidity pulled on X". | "Then this. The pool just got drained." |
| 2:05 | Tap the notification: Guard alert, your exit, live quote, Exit 100% to USDC. Wallet asks to approve. | "One tap from the alert to my exit, quoted live, signed in my wallet." |
| 2:20 | Solscan link, or the Fake Wallet approval on emulator. Back to the Check screen, "Data by CoinGecko API". | "Tailguard. Check before you buy, guard what you hold. Built on Coingecko onchain data and Solana Mobile." |

For the alert shot, use a real guarded token whose move crosses your limit (set the price drop to 15% and guard a volatile new token), or record the alert when it happens. Do not fake the notification.

## Submission text (short)

Tailguard is a native Android app for Seeker that checks any Solana token before you buy and guards the ones you hold. Scan a QR, paste a link, or tap the token you just copied, and in seconds you get a Danger, Caution or Clear read in plain language: mint and freeze authority, liquidity and how much you could sell before the price moves 2%, holder concentration, developer holdings, pool age, live sell pressure and Coingecko's GT Score. A live Jupiter quote shows what a $100 to $2,000 exit would actually get you. Guard a token, or connect your wallet over Mobile Wallet Adapter and guard everything you hold: Tailguard polls Coingecko onchain prices and pool liquidity, buzzes your phone when liquidity is pulled or the price caves, and opens straight to a one-tap exit to USDC that your wallet signs. Seeker Genesis holders guard unlimited tokens and see their .skr name. Coingecko data is called through a small proxy, so no API key ships in the APK.
