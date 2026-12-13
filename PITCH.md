# Tailguard demo

A token link lands in the chat. Before I buy, I want to see how much I could actually get back out. Tailguard puts that answer on my phone and keeps watching after I close the app.

## What to watch in 61 seconds

| Time | On screen |
| --- | --- |
| 0:00 | A chat link opens a Solana token check. Tailguard explains why holder concentration matters. |
| 0:11 | The $100, $500 and $2,000 Jupiter quotes show how the size of a sale changes the USDC return. |
| 0:17 | Tap Guard to start watching the token. |
| 0:25 | A separate MOONCAT alert shows a 17% price drop. Tapping the notification opens the affected token. |
| 0:36 | A test wallet connects through Mobile Wallet Adapter and signs a Sign In With Solana message. |
| 0:47 | Back in Tailguard, the wallet shows as verified. |

The opening chat illustrates the use case. The app footage was recorded on an Android emulator with live [CoinGecko API](https://www.coingecko.com/en/api) data. For the alert capture, I ran the scheduled check early. Tailguard measured the price change and generated the notification. The wallet used a demo account, and no trade was executed.

The token and alert footage comes from [build 10](https://github.com/printernft/tailguard/commit/ee4825b070279fdfeaa846c627b7219fd3830546). I recorded the wallet flow with Solana Mobile's Mock MWA Wallet on [build 11](https://github.com/printernft/tailguard/releases/tag/build-11), which updated the app identity URL and icon. [Install and test with an empty wallet](README.md#try-it-on-android).
