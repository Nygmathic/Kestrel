export interface NewsletterPayload {
  email: string;
  name: string;
  desk: string;
  subscribedAt: string;
  source: string;
}

export interface GoogleFormMapping {
  formResponseUrl: string;
  emailEntry: string;
  nameEntry: string;
  deskEntry: string;
}

const WEBHOOK_STORAGE_KEY = 'techjournal_newsletter_webhook_v1';

export const DEFAULT_NEWSLETTER_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbwd84JCpEBnTLTZJ_vx0koxPivzW_dVmAzHDKNLfTyX1iZ3Pv6M-cDx7-dytSwikfsuwA/exec';

export const APPS_SCRIPT_SNIPPET = `// Optional: if you created this project at script.google.com instead of
// Extensions > Apps Script, paste your Google Sheet ID between the quotes:
var SHEET_ID = "";

function getTargetSheet_() {
  var ss = SHEET_ID
    ? SpreadsheetApp.openById(SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  return ss.getActiveSheet();
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok", service: "techjournal newsletter" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getTargetSheet_();
    var data = JSON.parse(e.postData.contents);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Email", "Name", "Focus Track", "Subscribed At", "Source"]);
    }
    sheet.appendRow([
      data.email || "",
      data.name || "—",
      data.desk || "All Desks",
      data.subscribedAt || new Date().toISOString(),
      data.source || ""
    ]);
    SpreadsheetApp.flush();
    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", row: sheet.getLastRow() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;

export function getEnvWebhookUrl(): string {
  const raw = import.meta.env.VITE_NEWSLETTER_WEBHOOK_URL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function loadSavedWebhookUrl(): string {
  const envUrl = getEnvWebhookUrl();
  if (envUrl) return envUrl;
  try {
    const saved = (localStorage.getItem(WEBHOOK_STORAGE_KEY) || '').trim();
    if (saved) return saved;
  } catch {
    // Ignore storage failures
  }
  return DEFAULT_NEWSLETTER_WEBHOOK_URL;
}

export function saveWebhookUrl(url: string): void {
  try {
    const clean = url.trim();
    if (!clean) {
      localStorage.removeItem(WEBHOOK_STORAGE_KEY);
    } else {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage failures
  }
}

export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isGoogleAppsScriptUrl(url: string): boolean {
  return (
    url.includes('script.google.com') ||
    url.includes('script.googleusercontent.com')
  );
}

export function isGoogleFormUrl(url: string): boolean {
  return url.includes('docs.google.com/forms');
}

/**
 * Strips multi-account `/u/0/` or `/u/1/` segments from Google Apps Script Web App URLs.
 * Multi-account `/u/1/` URLs fail with "Sorry, unable to open the file at present" for visitors.
 */
export function normalizeAppsScriptUrl(url: string): string {
  const trimmed = url.trim();
  return trimmed.replace(
    /^(https:\/\/script\.google\.com\/macros)\/u\/\d+\/(s\/.+)$/i,
    '$1/$2'
  );
}

/**
 * Parses a Google Forms pre-filled URL (`viewform?usp=pp_url&entry.123=...`)
 * or mapped `formResponse?emailEntry=entry.123&...` URL into a submittable config.
 */
export function parseGoogleFormConfig(rawUrl: string): GoogleFormMapping | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (!parsed.hostname.includes('docs.google.com') || !parsed.pathname.includes('/forms/')) {
      return null;
    }

    // Strip multi-account `/u/N/` prefix inside `/forms/u/0/d/e/...`
    let pathname = parsed.pathname.replace(/\/forms\/u\/\d+\//i, '/forms/');
    pathname = pathname.replace(/\/(viewform|prefill|edit)\/?$/i, '/formResponse');
    if (!pathname.endsWith('/formResponse')) {
      pathname = pathname.replace(/\/+$/, '') + '/formResponse';
    }
    const formResponseUrl = `${parsed.origin}${pathname}`;

    const explicitEmail = parsed.searchParams.get('emailEntry');
    if (explicitEmail) {
      return {
        formResponseUrl,
        emailEntry: explicitEmail,
        nameEntry: parsed.searchParams.get('nameEntry') || '',
        deskEntry: parsed.searchParams.get('deskEntry') || '',
      };
    }

    const entries: Array<{ key: string; value: string }> = [];
    parsed.searchParams.forEach((value, key) => {
      if (/^entry\.\d+$/i.test(key)) {
        entries.push({ key, value: value.trim() });
      }
    });

    if (entries.length === 0) {
      return null;
    }

    let emailEntry = '';
    let nameEntry = '';
    let deskEntry = '';

    const remaining: Array<{ key: string; value: string }> = [];
    for (const item of entries) {
      const lower = item.value.toLowerCase();
      if (!emailEntry && (item.value.includes('@') || lower.includes('email'))) {
        emailEntry = item.key;
      } else {
        remaining.push(item);
      }
    }

    if (!emailEntry && remaining.length > 0) {
      emailEntry = remaining.shift()!.key;
    }

    for (const item of remaining) {
      const lower = item.value.toLowerCase();
      if (
        !deskEntry &&
        (lower.includes('desk') ||
          lower.includes('track') ||
          lower.includes('linux') ||
          lower.includes('silicon') ||
          lower.includes('security') ||
          lower.includes('workflow') ||
          lower.includes('engineering'))
      ) {
        deskEntry = item.key;
      } else if (!nameEntry) {
        nameEntry = item.key;
      } else if (!deskEntry) {
        deskEntry = item.key;
      }
    }

    return {
      formResponseUrl,
      emailEntry,
      nameEntry,
      deskEntry,
    };
  } catch {
    return null;
  }
}

export function serializeGoogleFormConfig(mapping: GoogleFormMapping): string {
  const url = new URL(mapping.formResponseUrl);
  if (mapping.emailEntry) url.searchParams.set('emailEntry', mapping.emailEntry);
  if (mapping.nameEntry) url.searchParams.set('nameEntry', mapping.nameEntry);
  if (mapping.deskEntry) url.searchParams.set('deskEntry', mapping.deskEntry);
  return url.toString();
}

export function diagnoseWebhookUrlError(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (!isValidWebhookUrl(trimmed)) {
    return 'Enter a valid https:// URL.';
  }
  if (trimmed.includes('docs.google.com/spreadsheets')) {
    return 'That is a Google Sheet URL, not a submission endpoint. Use the Google Form Bridge tab, SheetDB/SheetMonkey, or an Apps Script /exec URL.';
  }
  if (isGoogleAppsScriptUrl(trimmed) && !trimmed.includes('/exec')) {
    return 'That looks like an Apps Script editor link rather than a Web App URL. Click Deploy → New deployment → Web app and paste the URL ending in /exec.';
  }
  if (isGoogleFormUrl(trimmed) && !parseGoogleFormConfig(trimmed)) {
    return 'That is the standard Google Form share link, which does not include field IDs (entry.123). In the Form editor: make sure Responders = "Anyone with the link", set Collect email addresses = "Do not collect" and Limit to 1 response = OFF, then click ⋮ → "Get pre-filled link", fill sample values, click "Get link", and paste that URL here.';
  }
  return null;
}

/**
 * Posts a subscriber entry to:
 * 1. A Google Form (`formResponse`) connected to Google Sheets (zero Apps Script, zero login),
 * 2. A Google Apps Script Web App (`/exec`) using `no-cors` + `text/plain`, or
 * 3. A third-party Sheets plugin webhook (SheetMonkey, SheetDB, Make, Zapier).
 */
export async function submitToSheetsWebhook(
  webhookUrl: string,
  payload: NewsletterPayload
): Promise<void> {
  const cleanUrl = normalizeAppsScriptUrl(webhookUrl.trim());
  if (!isValidWebhookUrl(cleanUrl)) {
    throw new Error('Invalid Google Sheets endpoint URL.');
  }

  if (isGoogleFormUrl(cleanUrl)) {
    const formConfig = parseGoogleFormConfig(cleanUrl);
    if (!formConfig || !formConfig.emailEntry) {
      throw new Error('Google Form endpoint is missing its Email field mapping.');
    }

    const body = new URLSearchParams();
    body.set(formConfig.emailEntry, payload.email);
    if (formConfig.nameEntry) {
      body.set(formConfig.nameEntry, payload.name || '—');
    }
    if (formConfig.deskEntry) {
      body.set(formConfig.deskEntry, payload.desk || 'All Desks');
    }

    await fetch(formConfig.formResponseUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: body.toString(),
    });
    return;
  }

  if (isGoogleAppsScriptUrl(cleanUrl)) {
    await fetch(cleanUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    return;
  }

  if (cleanUrl.includes('sheetdb.io')) {
    const res = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        data: [
          {
            Email: payload.email,
            Name: payload.name || '—',
            'Focus Track': payload.desk || 'All Desks',
            'Subscribed At': payload.subscribedAt,
            Source: payload.source,
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`SheetDB returned HTTP ${res.status}. Verify your Sheet column headers: Email, Name, Focus Track, Subscribed At, Source.`);
    }
    return;
  }

  if (cleanUrl.includes('sheetmonkey.io')) {
    const res = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        Email: payload.email,
        Name: payload.name || '—',
        'Focus Track': payload.desk || 'All Desks',
        'Subscribed At': payload.subscribedAt,
        Source: payload.source,
      }),
    });

    if (!res.ok) {
      throw new Error(`SheetMonkey returned HTTP ${res.status}.`);
    }
    return;
  }

  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Sheets webhook returned HTTP ${res.status}.`);
  }
}
