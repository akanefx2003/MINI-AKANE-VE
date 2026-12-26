# mini-akane-bot

The bot only (without the deployment site).

## Run
```<div align="center">

<img src="./banner.svg" alt="mini-akane" width="100%">

<br><br>

<a href="https://mini-akane-web-session.onrender.com"><img src="https://img.shields.io/badge/DEPLOY-16a34a?sty
npm install
OWNER_NUMBER=33612345678 node index.js
```
`OWNER_NUMBER` = the number hosting the bot, international format, no + or spaces.
The pairing code shown in the console is always `AKANEMD9` (`PAIR_CODE` at the top of `index.js`).
Enter it in WhatsApp under "Linked devices". For a QR code instead: `PAIR_METHOD=qr`.

## Pictures (Black Clover theme)
In `themes.json`, paste direct https links:
- `image`: menu and command replies
- `profile`: bot profile picture (empty = same as `image`)

A direct link opens the picture itself (usually ends in .jpg or .png). Restart the bot after editing.

## Bot name
Fixed: `mini-akane`.
