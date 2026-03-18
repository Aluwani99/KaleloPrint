/* ================================================================
   SUPABASE.JS — Kalelo Print · Database Integration
   ================================================================
   SETUP — replace the 3 values in the CONFIG block below:

   SUPABASE_URL  → Project Settings → API → Project URL
   SUPABASE_ANON → Project Settings → API → anon / public  (starts with eyJ...)
   SITE_BASE     → your GitHub Pages base path
                   e.g. '/kalelo-print'  if hosted at username.github.io/kalelo-print
                        ''               if hosted at a custom domain (kaleloprint.co.za)
   ================================================================ */

'use strict';

/* ════════════════════════════════════════════════════
   ★  EDIT THESE 3 LINES — NOTHING ELSE NEEDS CHANGING
   ════════════════════════════════════════════════════ */
const SUPABASE_URL  = 'https://mhwtvjhpckbtbrjumxzl.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1od3R2amhwY2tidGJyanVteHpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4MzQ0OTAsImV4cCI6MjA4OTQxMDQ5MH0.6KRT6V5q3eRSPAiSusIajEenGjqevncyzW8m7Indy-0';   // ← see instructions below
const SITE_BASE     = '/kalelo-prints';   // ← '/kalelo-print' for GitHub Pages, '' for custom domain
/* ════════════════════════════════════════════════════ */

/* ── Helper: build a full URL that works on any host ── */
const _url = path => `${SITE_BASE}${path}`;

/* ── Load Supabase SDK from CDN ── */
const _sbScript = document.createElement('script');
_sbScript.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
document.head.appendChild(_sbScript);

let _sb = null;

_sbScript.onload = () => {
  _sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
  console.log('%c Supabase connected ✓', 'color:#3ecf8e;font-weight:bold;font-size:13px');
  DB.auth.onSessionReady();
};

_sbScript.onerror = () => {
  console.error('[KP] Could not load Supabase SDK — check your internet connection');
};

/* ================================================================
   DB NAMESPACE
   ================================================================ */
const DB = {};

DB._ready = () => new Promise((resolve, reject) => {
  if (_sb) return resolve(_sb);
  let tries = 0;
  const poll = setInterval(() => {
    if (_sb) { clearInterval(poll); resolve(_sb); }
    if (++tries > 50) { clearInterval(poll); reject(new Error('Supabase SDK did not load')); }
  }, 100);
});

DB._toast = (msg, type = 'info') => {
  if (typeof KP !== 'undefined') KP.toast.show(msg, type);
  else console.log(`[${type}] ${msg}`);
};

DB._btnLoad = (btn, loading, originalText) => {
  if (!btn) return;
  btn.disabled = loading;
  if (loading) {
    btn.dataset.orig = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + originalText;
  } else {
    btn.innerHTML = btn.dataset.orig || originalText;
  }
};


/* ================================================================
   DB.auth — Authentication
   ================================================================ */
DB.auth = {

  user: null,

  async onSessionReady() {
    try {
      const sb = await DB._ready();
      const { data: { session } } = await sb.auth.getSession();
      if (session?.user) {
        DB.auth.user = session.user;
        sessionStorage.setItem('kp_user_id',    session.user.id);
        sessionStorage.setItem('kp_user_email', session.user.email);
        DB.auth._applyLoggedInUI(session.user);
      }
      sb.auth.onAuthStateChange((_event, session) => {
        DB.auth.user = session?.user || null;
        if (DB.auth.user) {
          sessionStorage.setItem('kp_user_id',    DB.auth.user.id);
          sessionStorage.setItem('kp_user_email', DB.auth.user.email);
          DB.auth._applyLoggedInUI(DB.auth.user);
        } else {
          sessionStorage.removeItem('kp_user_id');
          sessionStorage.removeItem('kp_user_email');
          DB.auth._applyLoggedOutUI();
        }
      });
    } catch(e) {
      console.warn('[KP] Auth session check failed:', e.message);
    }
  },

  _applyLoggedInUI(user) {
    const btn = document.querySelector('.tb-login');
    if (btn) {
      btn.textContent = 'My Account';
      btn.onclick = () => window.location.href = _url('/pages/support/my-account.html');
    }
  },

  _applyLoggedOutUI() {
    const btn = document.querySelector('.tb-login');
    if (btn) {
      btn.textContent = 'Login';
      btn.onclick = () => { if (typeof KP !== 'undefined') KP.modal.open('login'); };
    }
  },

  async login(email, password, btn) {
    if (!email || !password) {
      DB._toast('Please enter your email and password', 'error');
      return false;
    }
    DB._btnLoad(btn, true, 'Logging in...');
    try {
      const sb = await DB._ready();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      DB._btnLoad(btn, false, 'Login to My Account');
      if (error) {
        const msg = error.message.toLowerCase().includes('invalid')
          ? 'Incorrect email or password. Please try again.'
          : error.message;
        DB._toast(msg, 'error');
        return false;
      }
      DB.auth.user = data.user;
      DB._toast('Welcome back! Redirecting...', 'success');
      setTimeout(() => window.location.href = _url('/pages/support/my-account.html'), 1200);
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Login to My Account');
      DB._toast('Login failed — please try again', 'error');
      console.error('[KP] Login error:', e);
      return false;
    }
  },

  async register({ firstName, lastName, email, phone, company, password }, btn) {
    if (!firstName || !lastName || !email || !password) {
      DB._toast('Please fill in all required fields', 'error');
      return false;
    }
    if (password.length < 8) {
      DB._toast('Password must be at least 8 characters', 'error');
      return false;
    }
    DB._btnLoad(btn, true, 'Creating account...');
    try {
      const sb = await DB._ready();

      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name:   firstName,
            last_name:    lastName,
            phone:        phone || null,
            company_name: company || null,
          }
        }
      });

      DB._btnLoad(btn, false, 'Create My Account');

      if (error) {
        // Common errors with friendly messages
        if (error.message.toLowerCase().includes('already registered')) {
          DB._toast('This email is already registered. Please log in instead.', 'error');
        } else {
          DB._toast(error.message, 'error');
        }
        return false;
      }

      // NOTE: The database trigger (handle_new_user) automatically creates
      // the profile row. We do NOT upsert here — that caused the conflict error.
      // The trigger fires on auth.users INSERT and is reliable.

      if (data.session) {
        // Auto-confirmed (email confirmation disabled) → go straight to account
        DB._toast(`Welcome to Kalelo Print, ${firstName}! 🎉`, 'success');
        setTimeout(() => window.location.href = _url('/pages/support/my-account.html'), 1500);
      } else {
        // Email confirmation required → tell the user to check inbox
        DB._toast(`Almost there, ${firstName}! Check your email to confirm your account.`, 'success');
        setTimeout(() => {
          document.getElementById('tab-login')?.classList.add('active');
          document.getElementById('tab-register')?.classList.remove('active');
        }, 2000);
      }
      return true;

    } catch(e) {
      DB._btnLoad(btn, false, 'Create My Account');
      DB._toast('Registration failed — please try again', 'error');
      console.error('[KP] Register error:', e);
      return false;
    }
  },

  async logout() {
    try {
      const sb = await DB._ready();
      await sb.auth.signOut();
    } catch(e) { /* ignore */ }
    sessionStorage.removeItem('kp_user_id');
    sessionStorage.removeItem('kp_user_email');
    DB._toast('You have been logged out', 'info');
    setTimeout(() => window.location.href = _url('/'), 1000);
  },

  async forgotPassword(email) {
    if (!email) { DB._toast('Please enter your email address first', 'error'); return false; }
    try {
      const sb = await DB._ready();
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${_url('/pages/support/register.html')}?reset=true`
      });
      if (error) { DB._toast(error.message, 'error'); return false; }
      DB._toast('Password reset email sent! Check your inbox.', 'success');
      return true;
    } catch(e) {
      DB._toast('Could not send reset email', 'error');
      return false;
    }
  },

  async changePassword(newPassword, btn) {
    if (!newPassword || newPassword.length < 8) {
      DB._toast('Password must be at least 8 characters', 'error');
      return false;
    }
    DB._btnLoad(btn, true, 'Updating...');
    try {
      const sb = await DB._ready();
      const { error } = await sb.auth.updateUser({ password: newPassword });
      DB._btnLoad(btn, false, 'Update Password');
      if (error) { DB._toast(error.message, 'error'); return false; }
      DB._toast('Password updated successfully!', 'success');
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Update Password');
      DB._toast('Could not update password', 'error');
      return false;
    }
  },

  isLoggedIn() {
    return !!DB.auth.user || !!sessionStorage.getItem('kp_user_id');
  },

  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = _url(`/pages/support/register.html?from=${encodeURIComponent(window.location.pathname)}`);
      return false;
    }
    return true;
  }
};


/* ================================================================
   DB.profile
   ================================================================ */
DB.profile = {

  async load() {
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id');
      if (!uid) return null;
      const { data, error } = await sb.from('profiles').select('*').eq('user_id', uid).single();
      if (error) { console.warn('Profile load:', error.message); return null; }
      return data;
    } catch(e) { console.warn('Profile load exception:', e.message); return null; }
  },

  async save({ firstName, lastName, phone, company, vatNumber }, btn) {
    const uid = sessionStorage.getItem('kp_user_id');
    if (!uid) { DB._toast('You must be logged in', 'error'); return false; }
    DB._btnLoad(btn, true, 'Saving...');
    try {
      const sb = await DB._ready();
      const { error } = await sb.from('profiles').update({
        first_name:   firstName,
        last_name:    lastName,
        phone:        phone   || null,
        company_name: company || null,
        vat_number:   vatNumber || null,
        updated_at:   new Date().toISOString(),
      }).eq('user_id', uid);
      DB._btnLoad(btn, false, 'Save Changes');
      if (error) { DB._toast('Could not save: ' + error.message, 'error'); return false; }
      DB._toast('Profile saved!', 'success');
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Save Changes');
      DB._toast('Save failed', 'error');
      return false;
    }
  },

  populate(data) {
    if (!data) return;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('profFirst',   data.first_name);
    set('profLast',    data.last_name);
    set('profEmail',   data.email);
    set('profPhone',   data.phone);
    set('profCompany', data.company_name);
    set('profVat',     data.vat_number);
    const greet = document.getElementById('dashGreeting');
    if (greet) greet.textContent = `Welcome back, ${data.first_name}. Here's your account overview.`;
    const name = document.getElementById('acctSidebarName');
    if (name) name.textContent = `${data.first_name} ${data.last_name}`;
  }
};


/* ================================================================
   DB.addresses
   ================================================================ */
DB.addresses = {

  async load() {
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id');
      if (!uid) return [];
      const { data, error } = await sb.from('addresses').select('*').eq('user_id', uid).order('is_default', { ascending: false });
      if (error) { console.warn('Address load:', error.message); return []; }
      return data || [];
    } catch(e) { return []; }
  },

  async save({ street, unit, suburb, city, province, postalCode }, btn) {
    const uid = sessionStorage.getItem('kp_user_id');
    if (!uid) { DB._toast('You must be logged in', 'error'); return false; }
    DB._btnLoad(btn, true, 'Saving...');
    try {
      const sb = await DB._ready();
      // Delete existing default first, then insert — avoids unique constraint issues
      await sb.from('addresses').delete().eq('user_id', uid).eq('is_default', true);
      const { error } = await sb.from('addresses').insert({
        user_id: uid, street, unit: unit || null,
        suburb, city, province, postal_code: postalCode, is_default: true,
      });
      DB._btnLoad(btn, false, 'Save Address');
      if (error) { DB._toast('Could not save address: ' + error.message, 'error'); return false; }
      DB._toast('Address saved!', 'success');
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Save Address');
      DB._toast('Save failed', 'error');
      return false;
    }
  },

  populate(addresses) {
    if (!addresses?.length) return;
    const a = addresses.find(x => x.is_default) || addresses[0];
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('addrStreet',   a.street);
    set('addrUnit',     a.unit);
    set('addrSuburb',   a.suburb);
    set('addrCity',     a.city);
    set('addrProvince', a.province);
    set('addrPostal',   a.postal_code);
  }
};


/* ================================================================
   DB.orders
   ================================================================ */
DB.orders = {

  async loadAll() {
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id');
      if (!uid) return [];
      const { data, error } = await sb.from('order_summary').select('*').eq('user_id', uid).order('created_at', { ascending: false });
      if (error) { console.warn('Orders load:', error.message); return []; }
      return data || [];
    } catch(e) { return []; }
  },

  async loadStats() {
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id');
      if (!uid) return { count: 0, total: 0 };
      const { data } = await sb.from('orders').select('total_amount').eq('user_id', uid);
      return {
        count: data?.length || 0,
        total: data?.reduce((s, o) => s + Number(o.total_amount), 0) || 0,
      };
    } catch(e) { return { count: 0, total: 0 }; }
  },

  renderCards(orders, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!orders.length) {
      el.innerHTML = `<div style="padding:40px;text-align:center;color:var(--muted)">
        <i class="fas fa-box-open" style="font-size:2rem;display:block;margin-bottom:12px"></i>
        No orders yet. <a href="${_url('/pages/shop/index.html')}" style="color:var(--red)">Start shopping</a>
      </div>`;
      return;
    }
    el.innerHTML = orders.map(o => {
      const date  = new Date(o.created_at).toLocaleDateString('en-ZA', { day:'numeric', month:'short', year:'numeric' });
      const total = `R${Number(o.total_amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',')}`;
      const pill  = { processing:'processing', shipped:'shipped', delivered:'delivered', pending:'processing', cancelled:'cancelled' }[o.status] || 'processing';
      return `<div class="order-card" data-status="${o.status}">
        <div class="order-head">
          <span class="order-num">${o.order_number}</span>
          <span class="order-date">${date}</span>
          <span class="status-pill ${pill}">${o.status.charAt(0).toUpperCase()+o.status.slice(1)}</span>
        </div>
        <div class="order-body">
          <div>
            <div class="order-prod-name">${o.products_summary || 'Order items'}</div>
            <div class="order-prod-meta">${o.tracking_number ? 'Tracking: '+o.tracking_number : (o.eta_date ? 'ETA: '+new Date(o.eta_date).toLocaleDateString('en-ZA') : '')}</div>
          </div>
          <div class="order-total"><small>Total</small>${total}</div>
        </div>
        <div style="border-top:var(--border);display:flex">
          ${o.status === 'delivered'
            ? `<button class="btn btn-outline" style="padding:10px 18px;font-size:11px;border:none;border-right:var(--border)" onclick="DB._toast('Reorder added to cart!','success')"><i class="fas fa-redo"></i> Reorder</button>`
            : `<button class="btn btn-outline" style="padding:10px 18px;font-size:11px;border:none;border-right:var(--border)" onclick="DB._toast('Tracking info sent to your email','info')"><i class="fas fa-map-marker-alt"></i> Track</button>`}
          <button class="btn btn-outline" style="padding:10px 18px;font-size:11px;border:none" onclick="DB._toast('Invoice downloading...','info')"><i class="fas fa-file-pdf"></i> Invoice</button>
        </div>
      </div>`;
    }).join('');
  }
};


/* ================================================================
   DB.wishlist
   ================================================================ */
DB.wishlist = {

  async load() {
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id');
      if (!uid) return [];
      const { data, error } = await sb.from('wishlist')
        .select('product_id, products(id, name, base_price, icon, categories(name))')
        .eq('user_id', uid);
      if (error) { console.warn('Wishlist load:', error.message); return []; }
      return data || [];
    } catch(e) { return []; }
  },

  async toggle(productId, productName) {
    const uid = sessionStorage.getItem('kp_user_id');
    if (!uid) { DB._toast('Please log in to save to wishlist', 'info'); return null; }
    try {
      const sb = await DB._ready();
      const { data: existing } = await sb.from('wishlist').select('id').eq('user_id', uid).eq('product_id', productId).maybeSingle();
      if (existing) {
        await sb.from('wishlist').delete().eq('id', existing.id);
        DB._toast(`${productName} removed from wishlist`, 'info');
        return false;
      } else {
        await sb.from('wishlist').insert({ user_id: uid, product_id: productId });
        DB._toast(`${productName} saved to wishlist!`, 'success');
        return true;
      }
    } catch(e) { DB._toast('Could not update wishlist', 'error'); return null; }
  }
};


/* ================================================================
   DB.reviews
   ================================================================ */
DB.reviews = {
  async loadPublished() {
    try {
      const sb = await DB._ready();
      const { data, error } = await sb.from('reviews').select('*').eq('is_published', true).order('published_at', { ascending: false }).limit(6);
      if (error) { console.warn('Reviews load:', error.message); return null; }
      return data;
    } catch(e) { return null; }
  }
};


/* ================================================================
   DB.quotes
   ================================================================ */
DB.quotes = {
  async submit({ firstName, lastName, email, phone, company, product, quantity, requiredBy, description, artworkStatus }, btn) {
    if (!firstName || !email || !product || !description) {
      DB._toast('Please complete all required fields', 'error');
      return false;
    }
    DB._btnLoad(btn, true, 'Submitting...');
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id') || null;
      const { error } = await sb.from('quote_requests').insert({
        user_id: uid, first_name: firstName, last_name: lastName,
        email, phone, company_name: company || null,
        product_service: product, quantity: quantity || null,
        required_by: requiredBy || null, description,
        artwork_status: artworkStatus || 'ready',
      });
      DB._btnLoad(btn, false, 'Submit Quote Request');
      if (error) { DB._toast('Could not submit: ' + error.message, 'error'); return false; }
      DB._toast("Quote submitted! We'll respond within 2 hours.", 'success');
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Submit Quote Request');
      DB._toast('Submission failed — please try again', 'error');
      return false;
    }
  }
};


/* ================================================================
   DB.contact
   ================================================================ */
DB.contact = {
  async submit({ firstName, lastName, email, phone, service, message }, btn) {
    if (!firstName || !email || !message) {
      DB._toast('Please fill in all required fields', 'error');
      return false;
    }
    DB._btnLoad(btn, true, 'Sending...');
    try {
      const sb  = await DB._ready();
      const uid = sessionStorage.getItem('kp_user_id') || null;
      const { error } = await sb.from('contact_messages').insert({
        user_id: uid, first_name: firstName, last_name: lastName,
        email, phone: phone || null, service_inquiry: service || null, message,
      });
      DB._btnLoad(btn, false, 'Send Message');
      if (error) { DB._toast('Could not send: ' + error.message, 'error'); return false; }
      DB._toast("Message sent! We'll be in touch within 2 hours.", 'success');
      return true;
    } catch(e) {
      DB._btnLoad(btn, false, 'Send Message');
      DB._toast('Send failed — please try again', 'error');
      return false;
    }
  }
};
