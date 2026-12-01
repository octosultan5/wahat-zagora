/**
 * Wahat Zagora Unified Lead Backend (Google Sheets Apps Script + Supabase + LocalStorage)
 * Phone / WhatsApp: +212 635 67 67 16
 */
window.WahatBackend = (function () {
  const STORAGE_KEY = 'wahat_zagora_leads_v1';
  const CONFIG_KEY = 'wahat_zagora_config_v1';

  // Optional default pre-configured endpoints (can be overridden in admin.html Settings)
  const DEFAULT_CONFIG = {
    googleSheetUrl: '', // Paste Google Apps Script Web App URL here or in admin.html
    supabaseUrl: '',    // Paste Supabase Project URL (https://xxx.supabase.co)
    supabaseKey: '',    // Paste Supabase anon public key
    adminPin: '0635'
  };

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
      return Object.assign({}, DEFAULT_CONFIG, saved);
    } catch {
      return Object.assign({}, DEFAULT_CONFIG);
    }
  }

  function saveConfig(cfg) {
    const merged = Object.assign(getConfig(), cfg);
    localStorage.setItem(CONFIG_KEY, JSON.stringify(merged));
    return merged;
  }

  function getLocalLeads() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveLocalLeads(leads) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  }

  async function submitLead(payload) {
    const lead = {
      id: 'WZ-' + Date.now().toString(36).toUpperCase(),
      created_at: new Date().toISOString(),
      name: payload.name || '',
      phone: payload.phone || '',
      city: payload.city || '',
      service: payload.service || '',
      size: payload.size || '',
      lang: payload.lang || 'ar',
      status: 'Nouveau',
      estimate_mad: 0,
      notes: ''
    };

    // 1. Always save locally first (zero data loss)
    const leads = getLocalLeads();
    leads.unshift(lead);
    saveLocalLeads(leads);

    const cfg = getConfig();

    // 2. Sync to Google Sheets Apps Script if configured
    if (cfg.googleSheetUrl) {
      try {
        await fetch(cfg.googleSheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create', ...lead })
        });
      } catch (err) {
        console.warn('Google Sheet sync warning:', err);
      }
    }

    // 3. Sync to Supabase if configured
    if (cfg.supabaseUrl && cfg.supabaseKey) {
      try {
        await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/wahat_leads`, {
          method: 'POST',
          headers: {
            'apikey': cfg.supabaseKey,
            'Authorization': `Bearer ${cfg.supabaseKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify(lead)
        });
      } catch (err) {
        console.warn('Supabase sync warning:', err);
      }
    }

    return lead;
  }

  async function fetchAllLeads() {
    const cfg = getConfig();

    // Try Supabase first if configured
    if (cfg.supabaseUrl && cfg.supabaseKey) {
      try {
        const res = await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/wahat_leads?select=*&order=created_at.desc`, {
          headers: {
            'apikey': cfg.supabaseKey,
            'Authorization': `Bearer ${cfg.supabaseKey}`
          }
        });
        if (res.ok) {
          const remote = await res.json();
          saveLocalLeads(remote);
          return { source: 'supabase', leads: remote };
        }
      } catch (err) {
        console.warn('Supabase fetch fallback:', err);
      }
    }

    // Try Google Sheets GET if configured
    if (cfg.googleSheetUrl) {
      try {
        const res = await fetch(`${cfg.googleSheetUrl}?action=list`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.leads)) {
            saveLocalLeads(data.leads);
            return { source: 'google_sheets', leads: data.leads };
          }
        }
      } catch (err) {
        console.warn('Google Sheets fetch fallback:', err);
      }
    }

    return { source: 'local', leads: getLocalLeads() };
  }

  async function updateLead(id, updates) {
    const leads = getLocalLeads().map(l => (l.id === id ? Object.assign({}, l, updates) : l));
    saveLocalLeads(leads);

    const cfg = getConfig();
    if (cfg.supabaseUrl && cfg.supabaseKey) {
      try {
        await fetch(`${cfg.supabaseUrl.replace(/\/$/, '')}/rest/v1/wahat_leads?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: {
            'apikey': cfg.supabaseKey,
            'Authorization': `Bearer ${cfg.supabaseKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(updates)
        });
      } catch (err) {
        console.warn('Supabase update warning:', err);
      }
    }

    if (cfg.googleSheetUrl) {
      try {
        await fetch(cfg.googleSheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update', id, ...updates })
        });
      } catch (err) {
        console.warn('Google Sheet update warning:', err);
      }
    }

    return leads;
  }

  return { getConfig, saveConfig, submitLead, fetchAllLeads, updateLead, getLocalLeads, saveLocalLeads };
})();
