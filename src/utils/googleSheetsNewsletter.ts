export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface LinkedSheetConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetId: number;
  sheetTitle: string;
  availableTabs: SheetTabMeta[];
}

export interface SubscriberRow {
  rowIndex: number; // 0-based index in the sheet
  email: string;
  name: string;
  desk: string;
  subscribedAt: string;
  source: string;
}

export interface SheetSubscribersResult {
  hasHeaderRow: boolean;
  subscribers: SubscriberRow[];
}

const SHEET_CONFIG_KEY = 'techjournal_newsletter_sheet_v1';
const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export function loadLinkedSheetConfig(): LinkedSheetConfig | null {
  try {
    const raw = localStorage.getItem(SHEET_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.spreadsheetId === 'string' &&
      typeof parsed.sheetTitle === 'string' &&
      typeof parsed.sheetId === 'number'
    ) {
      return parsed as LinkedSheetConfig;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLinkedSheetConfig(config: LinkedSheetConfig | null): void {
  try {
    if (!config) {
      localStorage.removeItem(SHEET_CONFIG_KEY);
    } else {
      localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage errors
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function escapeSheetTitle(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

async function parseGoogleError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error?.message) return String(data.error.message);
  } catch {
    // Ignore JSON parse error
  }
  return `Google Sheets request failed (HTTP ${res.status})`;
}

export class SheetsAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

async function authorizedSheetsFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError('Your Google session expired. Please sign in with Google again.');
  }
  if (!res.ok) {
    throw new Error(await parseGoogleError(res));
  }
  return res;
}

/**
 * Fetches spreadsheet metadata to discover actual sheet tab names (never hardcodes "Sheet1").
 */
export async function fetchSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string,
  preferredSheetTitle?: string
): Promise<LinkedSheetConfig> {
  const fields = encodeURIComponent(
    'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title)'
  );
  const res = await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=${fields}`,
    accessToken
  );
  const data = await res.json();

  const rawSheets = Array.isArray(data.sheets) ? data.sheets : [];
  const availableTabs: SheetTabMeta[] = rawSheets
    .map((s: { properties?: { sheetId?: number; title?: string } }) => ({
      sheetId: Number(s?.properties?.sheetId ?? 0),
      title: String(s?.properties?.title ?? ''),
    }))
    .filter((t: SheetTabMeta) => Boolean(t.title));

  if (availableTabs.length === 0) {
    throw new Error('This Google Spreadsheet has no readable worksheet tabs.');
  }

  const chosen =
    (preferredSheetTitle && availableTabs.find((t) => t.title === preferredSheetTitle)) ||
    availableTabs.find((t) => t.title.toLowerCase() === 'subscribers') ||
    availableTabs[0];

  return {
    spreadsheetId: String(data.spreadsheetId || spreadsheetId),
    spreadsheetTitle: String(data.properties?.title || 'Newsletter Subscribers'),
    spreadsheetUrl: String(
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    ),
    sheetId: chosen.sheetId,
    sheetTitle: chosen.title,
    availableTabs,
  };
}

/**
 * Creates a brand-new Google Spreadsheet pre-formatted for newsletter subscriber collection.
 */
export async function createSubscriberSpreadsheet(
  accessToken: string,
  title = 'techjournal Newsletter Subscribers'
): Promise<LinkedSheetConfig> {
  const res = await authorizedSheetsFetch(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Subscribers',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });
  const created = await res.json();
  const spreadsheetId = String(created.spreadsheetId);
  const firstSheet = created.sheets?.[0]?.properties;
  const sheetId = Number(firstSheet?.sheetId ?? 0);
  const sheetTitle = String(firstSheet?.title ?? 'Subscribers');

  // Seed header columns in the newly created spreadsheet
  const headerRange = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1:E1`);
  await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${headerRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [['Email', 'Name', 'Focus Desk', 'Subscribed At', 'Source']],
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetTitle: String(created.properties?.title || title),
    spreadsheetUrl: String(
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    ),
    sheetId,
    sheetTitle,
    availableTabs: [{ sheetId, title: sheetTitle }],
  };
}

/**
 * Reads subscriber rows from the selected worksheet tab.
 */
export async function readSubscribersFromSheet(
  config: LinkedSheetConfig,
  accessToken: string
): Promise<SheetSubscribersResult> {
  const range = encodeURIComponent(`${escapeSheetTitle(config.sheetTitle)}!A1:E`);
  const res = await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(config.spreadsheetId)}/values/${range}`,
    accessToken
  );
  const data = await res.json();
  const rows: string[][] = Array.isArray(data.values) ? data.values : [];

  if (rows.length === 0) {
    return { hasHeaderRow: false, subscribers: [] };
  }

  const firstCell = String(rows[0]?.[0] || '').trim().toLowerCase();
  const hasHeaderRow = firstCell === 'email' || firstCell === 'email address';
  const startIndex = hasHeaderRow ? 1 : 0;

  const subscribers: SubscriberRow[] = [];
  for (let i = startIndex; i < rows.length; i += 1) {
    const row = rows[i] || [];
    const email = String(row[0] || '').trim();
    if (!email) continue;
    subscribers.push({
      rowIndex: i,
      email,
      name: String(row[1] || '').trim(),
      desk: String(row[2] || '').trim(),
      subscribedAt: String(row[3] || '').trim(),
      source: String(row[4] || '').trim(),
    });
  }

  return { hasHeaderRow, subscribers };
}

/**
 * Prepends the standard 5-column header row when linking an empty or unheaded worksheet.
 */
export async function initializeSheetHeaders(
  config: LinkedSheetConfig,
  accessToken: string
): Promise<void> {
  const range = encodeURIComponent(`${escapeSheetTitle(config.sheetTitle)}!A1:E1`);
  await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(config.spreadsheetId)}/values/${range}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [['Email', 'Name', 'Focus Desk', 'Subscribed At', 'Source']],
      }),
    }
  );
}

/**
 * Appends a single validated subscriber record to the linked Google Sheet.
 */
export async function appendSubscriberToSheet(
  config: LinkedSheetConfig,
  accessToken: string,
  entry: {
    email: string;
    name: string;
    desk: string;
    subscribedAt: string;
    source: string;
  }
): Promise<void> {
  const range = encodeURIComponent(`${escapeSheetTitle(config.sheetTitle)}!A:E`);
  await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(config.spreadsheetId)}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            entry.email,
            entry.name || '—',
            entry.desk || 'All Desks',
            entry.subscribedAt,
            entry.source,
          ],
        ],
      }),
    }
  );
}

/**
 * Deletes a specific subscriber row by its 0-based sheet index using batchUpdate.
 */
export async function deleteSubscriberRowFromSheet(
  config: LinkedSheetConfig,
  accessToken: string,
  rowIndex: number
): Promise<void> {
  await authorizedSheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(config.spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: config.sheetId,
                dimension: 'ROWS',
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      }),
    }
  );
}
