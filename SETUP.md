# YWR Cash Recon: go-live steps

Built like ywr-inventory: Cloudflare Pages, a D1
database, an R2 bucket for slip photos, and sign-in
through the YWR Hub. Run the commands from inside this
folder.

## 1. Create the database

    npx wrangler d1 create ywr-cash

Copy the `database_id` it prints into `wrangler.toml`,
replacing `PASTE-D1-ID-HERE`. Then build the tables:

    npx wrangler d1 migrations apply ywr-cash --remote

## 2. Create the slip photo bucket

    npx wrangler r2 bucket create ywr-cash-slips

## 3. Deploy

Create the GitHub repo (yourwirelessrepairs/ywr-cash)
and the Pages project named `ywr-cash`, the same way
you did for ywr-inventory.

## 4. Add the hub secret

In the Pages project settings, add a secret named
`HUB_SECRET` with the same value the hub and the other
sites use. Redeploy after adding it.

For local testing, copy `.dev.vars` from ywr-inventory
into this folder and run:

    npx wrangler d1 migrations apply ywr-cash --local
    npx wrangler pages dev .

## 5. Attach it to the hub

Push the hub first (it has the two new email types and
the cash icon). Then in the hub, open Manage sites and
add:

- Name: `Cash Deposits` (exactly this; the hub turns the
  name into the site id `cash-deposits`, which this site
  checks on every sign-in)
- URL: `https://ywr-cash.pages.dev`
- Color `#ff6b6b` (red) and the cash icon

Then give people access under Staff and access. Only
people you add there can open the site.

- Staff: Cash Drawer Recon, Cash Sales and Deposit
  Slips, only for the stores you tick in Admin.
- Manager: every store, approves slips, and the Admin
  tab.
- You (owner): everything, plus deleting slips.

## 6. Load the data

Open the site from the hub, go to Admin, Import data,
and choose the Cash Drawer Walk file. That adds the
stores. Then open Store access and tick each
employee's stores.

## If the site address is different

If Cloudflare gives the project another address, use
that address in the hub's Manage sites entry. Nothing
in this folder needs to change.
