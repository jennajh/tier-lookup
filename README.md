# Tier Lookup

A voice-friendly web app for checking which resale tier a clothing brand belongs to (Good, Better, Best, Specialty), and changing it on the spot. Built for a thrift store manager.

## The problem

Sorting donations means answering "what tier is this brand?" over and over. The existing tool was an AI assistant that identified brands and looked up their tiers.

## The pivot

My first plan was photo-based brand identification, and I built a form to collect labeled item photos for it. Feedback from the user changed the scope: he wanted live verbal input, text answers, up-to-date tiers, and no pricing or photo capture in the first version.

A known brand's tier is a lookup, not a judgment call. So this version uses no language model at all.

## How it works

```
Phone (index.html on GitHub Pages)
  |  browser speech recognition, spoken replies
  v
Google Apps Script web app (Code.gs)
  |  lookup, PIN check, write lock
  v
Google Sheet (brand, tier)
```

- **Voice or typing:** "Nike" looks it up. "Move Nike to Better" proposes a change.
- **Confirm before writing:** speech recognition makes mistakes, so changes need a "yes" or a tap on Save.
- **Read-back:** the script re-reads the cell before reporting success.
- **PIN for edits:** five wrong tries pauses editing for 10 minutes.
- **The sheet is the database:** it can still be edited by hand.

## Setup

1. In a Google Sheet with `Brand` in A1 and `Tier` in B1, open Extensions > Apps Script and paste in `Code.gs`.
2. Add a script property named `PIN`.
3. Deploy as a web app: execute as yourself, access for anyone.
4. Put the `/exec` URL into `API` in `index.html`.
5. Publish `index.html` with GitHub Pages.

## Limitations

- Anyone with the URL can look up brands.
- The PIN lockout is shared, so a stranger's bad guesses also pause editing for the real user.
- Speech recognition support varies by browser.
- Unlisted brands get no suggested tier.

## Next

- Suggest a tier for unlisted brands with an LLM, with the key kept server-side.
