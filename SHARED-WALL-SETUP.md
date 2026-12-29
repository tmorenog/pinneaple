# Turning on the Shared Idea Wall 🍍

The Chapter 4 mailbox can be **device-only** (works right now, no setup) or a **shared wall**
where anyone who plays can post an idea and everyone sees the same list.

Until you do the steps below, the game automatically uses the device-only mailbox — nothing
breaks, it just won't share between devices. The mailbox will say
"📵 Showing this device only" until the wall is connected.

## Make it shared (about 5 minutes, free)

1. Go to **vercel.com** and open your **pinneaple** project.
2. Click the **Storage** tab → **Create Database** → choose **KV** (Upstash Redis).
3. Give it any name → **Create**, then **Connect** it to the pinneaple project.
   - Vercel automatically adds the needed settings (`KV_REST_API_URL`, `KV_REST_API_TOKEN`).
4. **Redeploy**: Deployments tab → the latest one → the **⋯** menu → **Redeploy**.
5. Done! Open the game, unlock the mailbox, and it should say
   "🌍 Shared idea wall — everyone who plays can see these!"

## Deleting ideas from the shared wall (optional)

Anyone can *post*, but only you should be able to *delete*. To enable that:

1. In Vercel → pinneaple → **Settings** → **Environment Variables**.
2. Add one named `WALL_ADMIN_KEY` with any secret value you choose (e.g. a password).
3. Redeploy.
4. In the game, when you tap **Delete** on an idea, it asks for that key once (it's remembered
   on your device after that).

## The spoiler vault code

Opening the mailbox asks for a code so players don't spoil Chapter 4 for themselves.
The current code is **88334**. (It lives in the code and can be changed later if you want.)
