# Supabase setup for NowHanzi v79

Project: `latgnekiqbymybcahjlu` — https://supabase.com/dashboard/project/latgnekiqbymybcahjlu

Accounts: sign up with **email + username + password**, log in with **email or
username**, no email confirmation. Do these steps once, in order.

## 1. Auth settings (Dashboard)

1. **Authentication → Sign In / Providers → Email**: Email provider **on**, **Confirm email OFF**, minimum password length 6. Save.
2. **Authentication → Sign In / Providers → Anonymous sign-ins: OFF** (not used any more).
3. **Authentication → URL Configuration → Site URL**: `http://localhost:5173` for now (change to the real site later).

## 2. SQL (Dashboard → SQL Editor → New query)

Open each file, copy all its text, paste, press **Run**. Order matters.

| Order | File | What it does |
| --- | --- | --- |
| 1 | `migrations/001_accounts_hv.sql` | **Deletes the old `hv` table**, creates `profiles` (unique username), the sign-up trigger, `username_available`, `login_email` (login by username, max 10 wrong tries / 15 min), and a fresh `hv` table owned by each account |
| 2 | `migrations/002_boards.sql` | `school_total` (10.000 rule), `week_board`, `prize_board` |
| 3 | `migrations/003_codes.sql` | Activation codes on the server (`redeem_code`, `make_code`, `is_owner`), secret salt, `owners`, `ent` |
| 4 | `migrations/004_progress.sql` | `progress` table: each account's learning progress, so the same account continues on another computer or phone |

Each should end with "Success. No rows returned".

## 3. Owner account

1. Open the app and **sign up** your own account (the owner).
2. Dashboard → **Authentication → Users** → find your email → copy **User UID**.
3. SQL Editor, run (replace the UID):

```sql
insert into public.owners (uid) values ('PASTE-USER-UID-HERE');
```

4. Reload the app and log in: the **eye button** appears in the top bar.

## 4. Security

- **Settings → API Keys**: roll (rotate) the **secret / service_role** key. It must never be in `.env` with a `VITE_` prefix.
- The app's `.env` needs only:

```
VITE_SUPABASE_URL=https://latgnekiqbymybcahjlu.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable key>
```

## 5. Check it works

Run in the SQL Editor after signing up one account in the app:

```sql
select p.username, u.email, h.total_points
from public.profiles p join auth.users u on u.id = p.id
left join public.hv h on h.id = p.id;
```

You should see your username, email and points (the `hv` row appears a few seconds after entering the campus).
