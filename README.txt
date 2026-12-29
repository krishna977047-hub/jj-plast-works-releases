================================================================
  JJ PLAST WORKS — ID CARD & PVC ERP (v3.2 AUTO-UPDATE READY)
  Shop No. 29, 1st Floor, Shobhit Complex, Nagar Nigam Road,
  Jabalpur (M.P.) | Mob: 94249-56677
  Admin: Usha Kriplani | Email: kishorkriplani@gmail.com
================================================================

1) TURANT CHALANA (Chrome Mode - Bina Electron)
- "START-WEB.bat" par double-click karein.
- Pehli baar packages install honge (internet ON rakhein).
- Chrome me http://localhost:5173 apne aap khul jayega!

2) DESKTOP APP WINDOW CHALANA (Electron Mode)
- "START-APP.bat" par double-click karein.
- Agar kabhi Electron binary download atak jaye, toh CMD me chalayein:
    node node_modules\electron\install.js

3) WINDOWS .EXE INSTALLER BANANA (Standard Account Friendly)
- "BUILD-EXE.bat" par double-click karein.
- 'release' folder me "JJ Plast Works ERP Setup 3.2.0.exe" ban jayega.

4) CLOUD .EXE BUILD + AUTO-UPDATE (GitHub Free Setup)
- GitHub par repo banayein: jj-plast-works-releases
- package.json me "YOUR_GITHUB_USERNAME" ko apne GitHub username se badlein.
- Is poore folder ko GitHub par push karein.
- '.github/workflows/build-windows-exe.yml' se Actions tab me .exe ban jayega.
- Future updates ke liye package.json ka "version" badha kar tag push karein:
    git tag v3.3.0
    git push --tags
  Release me .exe, .blockmap aur latest.yml publish honge aur installed app
  khud naya update download kar lega.

SHORTCUTS:
- F1       : POS Billing
- F2       : Job Orders & Raincoat Repair
- Ctrl + K : Spotlight Search (Items, Parties, Bills)
- Esc      : Close Modal / Search
