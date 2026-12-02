# Macro Auction

An 8-team classroom game based on ECO205 topics: money markets, interest rates, monetary and fiscal policy, aggregate demand, the spending multiplier, crowding out, policy lags, and automatic stabilizers.

## Run locally

1. Install Node.js 18 or later.
2. From this folder, run `npm start`.
3. Open `http://localhost:3000` and create a room.
4. Share the room code, the lobby QR code, or its join link. Players choose a team; the first player names it and later players can join it.
5. The host can start once all eight teams have at least one player.

The server stores rooms in memory. Restarting the service clears active rooms. Use nicknames; do not enter personal information.

## Game flow

1. Eight cases are auctioned in public ascending bids. Everyone can read each case, difficulty, and reward before bidding. Winning bids are deducted from the team wallet.
2. Teams solve their case and submit to the host. Optional clues can be bought, but they are never required. An approved solution earns the case reward.
3. Seven mystery effects are auctioned publicly. The effect names and transaction history stay hidden until the end. A team needs at least $100B to bid and can win only one effect.
4. Effects are revealed privately to their winning teams as they are activated. Final balances and the effect transaction list appear at the end.

Starting wallets are unequal and range from $180B to $820B. Each team sees its shared balance throughout the game; other teams cannot see it until the final leaderboard. The game uses fictional money and simplified classroom scenarios; it is not financial advice.

## Render deployment

`render.yaml` configures the free web service in Singapore. The live site is hosted at https://dau-truong-vi-mo-dawb.onrender.com. The free service may sleep while idle; active rooms can be lost when the service restarts.
