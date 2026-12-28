# Crew Hours

One control panel for the owner, a private page for each crew member, and a private statement link for each client bill.

| Page | Who opens it | What it shows |
|---|---|---|
| `/` | Owner, with a password | Who is working now, hours to approve, costs per job site, crew, bills |
| `/w/<link>` | One crew member | Clock in and out, add hours, their own hours and pay |
| `/s/<link>` | One client | Hours, rate and cost per job site. Never what the crew is paid |

## How hours move

1. A crew member clocks out or adds hours by hand. The control panel shows it within about 5 seconds.
2. The owner approves. Approval locks the hours and both rates (what you pay, what the client pays).
3. The owner makes a client bill. Hours already on a bill cannot be billed again unless that bill is cancelled.
4. "Mark paid" records what was paid to the crew. It does not move money.

Not included: overtime rules, payroll deductions, GPS.

## Put it online (Cloudflare)

Live at https://crew-hours.kengta.workers.dev. After a change, run `npm run deploy`.

To set it up on another Cloudflare account, remove `database_id` from `wrangler.jsonc` first, then:

```
npm install
npx wrangler login
npm run deploy                            # creates the database on the first run
npx wrangler secret put ADMIN_PASSWORD    # the owner's password: make it long
```

Put the new database id back in `wrangler.jsonc` afterwards. To change the password, run the last command again; everyone signed in is signed out.

## Work on it

Copy `.dev.vars.example` to `.dev.vars`, then `npm run dev`. `npm test` runs the checks against a throwaway database.

No names, rates or hours are stored in this repository. They live only in the Cloudflare database.
