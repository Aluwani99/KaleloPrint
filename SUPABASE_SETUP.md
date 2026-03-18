# Kalelo Print — Supabase Database Setup Guide

## Step 1: Create Your Supabase Project

1. Go to https://supabase.com and sign up (free)
2. Click **New Project**
3. Name it `kalelo-print`, choose a strong password, select **South Africa** region
4. Wait ~2 minutes for the project to provision

---

## Step 2: Run the Database SQL

1. In your Supabase dashboard, click **SQL Editor** in the left sidebar
2. Click **New Query**
3. Open the file `kalelo-print-database.sql` (provided separately)
4. Paste the entire contents into the editor
5. Click **Run** (green button)
6. You should see: "Success. No rows returned"

This creates all 14 tables, seeds your 24 products, 6 reviews, stock items and discount codes.

---

## Step 3: Connect the Website

1. In Supabase dashboard, go to **Project Settings → API**
2. Copy your **Project URL** (looks like `https://abcdefgh.supabase.co`)
3. Copy your **anon / public** key (long string starting with `eyJ...`)
4. Open the file `js/supabase.js` in your kalelo-print folder
5. Replace the two placeholder values at the top:

```javascript
const SUPABASE_URL  = 'https://YOUR_PROJECT_ID.supabase.co';  // ← paste your URL
const SUPABASE_ANON = 'YOUR_ANON_PUBLIC_KEY';                  // ← paste your anon key
```

Save the file. That's it — the website is now connected to your live database.

---

## Step 4: Enable Email Auth

1. In Supabase, go to **Authentication → Providers**
2. Make sure **Email** is enabled (it is by default)
3. Optional: Go to **Authentication → Email Templates** to customise welcome/reset emails

---

## Step 5: Test It

1. Deploy your site to Netlify (drag and drop the kalelo-print folder)
2. Go to `/pages/support/register.html`
3. Create a test account — you should see your profile appear in:
   - Supabase dashboard → **Table Editor → profiles**
4. Fill in a quote form — it appears in **quote_requests** table
5. Contact form → appears in **contact_messages** table

---

## What's Connected to the Database

| Page | What it saves/loads |
|------|---------------------|
| Register | Creates real user account + profile row |
| Login | Authenticates against Supabase Auth |
| My Account → Profile | Loads and saves your name, phone, company, VAT |
| My Account → Address | Loads and saves delivery address |
| My Account → Password | Changes password via Supabase Auth |
| My Account → Dashboard | Shows real order count and total spent |
| My Account → Wishlist | Loads saved products from `wishlist` table |
| My Orders | Loads real orders from `orders` table |
| Request a Quote | Saves to `quote_requests` table |
| Contact Us | Saves to `contact_messages` table |
| Shop Wishlist ♡ | Saves/removes from `wishlist` table (when logged in) |
| Testimonials | Loads published reviews from `reviews` table |

---

## Viewing Submissions

In your Supabase dashboard → **Table Editor**:
- **quote_requests** — all quote form submissions
- **contact_messages** — all contact form submissions
- **orders** — customer orders (when you connect checkout)
- **profiles** — registered customer profiles
- **stock** — your inventory (edit quantities here)

---

## Admin Email Notifications (Optional)

To get an email when a quote or contact form is submitted:

1. In Supabase, go to **Database → Webhooks**
2. Create a webhook on the `quote_requests` table (INSERT event)
3. Point it to a free service like [Make.com](https://make.com) or [Zapier](https://zapier.com)
4. Configure it to send you an email

---

## Costs

Everything above is on the **Supabase Free Tier**:
- Up to 500MB database storage
- Up to 50,000 monthly active users
- Unlimited API requests
- **Free forever** for small projects

When you grow, the Pro plan is $25/month (~R465/month).
