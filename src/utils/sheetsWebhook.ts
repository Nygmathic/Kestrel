export interface NewsletterPayload {
  email: string;
  name: string;
  desk: string;
  subscribedAt: string;
  source: string;
  passcode?: string;
}

export interface GoogleFormMapping {
  formResponseUrl: string;
  emailEntry: string;
  nameEntry: string;
  deskEntry: string;
}

export interface ArticleComment {
  id: string;
  slug: string;
  parentId?: string;
  authorName: string;
  body: string;
  createdAt: string;
  reactions?: Record<string, number>;
  myReactions?: string[];
}

export interface MemberSession {
  token: string;
  name: string;
  emailHint: string;
  expiresAt?: string;
}

export interface CommentsFetchResult {
  mode: 'comments-v3' | 'legacy';
  autoApprove: boolean;
  comments: ArticleComment[];
}

export interface SubscribeWebhookResult {
  ok?: boolean;
  code?: string;
  status?: string;
  alreadySubscribed?: boolean;
  email?: string;
  token?: string;
  generatedToken?: string;
  name?: string;
  emailHint?: string;
  expiresAt?: string;
  message?: string;
}

const WEBHOOK_STORAGE_KEY = 'techjournal_newsletter_webhook_v1';
const MEMBER_SESSION_KEY = 'techjournal_member_session_v1';
const COMMENT_CLIENT_ID_KEY = 'tj_comment_client_id_v1';
export const LAST_SUBSCRIBED_STORAGE_KEY = 'tj_last_subscribed_v1';
export const EXTRA_COMMENT_EMOJIS = ['🔥', '💡', '👏', '🚀', '❤️', '🧠', '⚡'] as const;

const PREVIOUS_DEFAULT_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbwd84JCpEBnTLTZJ_vx0koxPivzW_dVmAzHDKNLfTyX1iZ3Pv6M-cDx7-dytSwikfsuwA/exec';

export const DEFAULT_NEWSLETTER_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbzjRHUu125XxQ2BEj-ATucQHloAkVwL5NABNuyfI4gBpBGW3FI0T5X1tPt1oUgpDICTfQ/exec';

export const APPS_SCRIPT_MANIFEST = `{
  "timeZone": "UTC",
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": [
    "https://www.googleapis.com/auth/spreadsheets"
  ],
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
`;

export const APPS_SCRIPT_SNIPPET = `/**
 * techjournal Unified Google Apps Script Web App (Subscriber Passcode & Comment Token Edition)
 * Handles:
 *   1. Newsletter Signup with Passcode or Auto-Generated Comment Token (action: "subscribe")
 *   2. Subscriber Unlock via Email + Passcode/Token, or Raw Comment Token (action: "member_login" / "request_token")
 *   3. Self-Service Passcode / Comment Token Reset for Active Subscribers (action: "reset_token" / "reset_passcode")
 *   4. Publicly Readable Comments & Threaded Replies with Subscriber Token Gate (GET ?action=comments&slug=... / POST action: "post_comment")
 *   5. Emoji & Thumb Comment Reactions (action: "react_comment")
 *   6. Token Sign-Out & Self-Service Unsubscribe (action: "sign_out", "remove_account")
 *
 * Permissions needed: Google Sheets ONLY (no MailApp, no email-sending authorization).
 * Setup:
 *   - Paste into Extensions > Apps Script inside your Google Sheet (or script.google.com with SHEET_ID set).
 *   - Replace appsscript.json if custom scopes are enabled (uses only spreadsheets scope).
 *   - Deploy > Manage deployments -> Edit -> New version -> Deploy (Execute as: Me | Who has access: Anyone).
 */

// Optional: paste your Google Sheet ID between the quotes if deploying standalone at script.google.com.
// Leave empty "" if opened directly via Extensions > Apps Script inside the spreadsheet.
var SHEET_ID = "";

// Set to false if you prefer manual moderation in the "Comments" sheet (toggle Approved column TRUE/FALSE).
var AUTO_APPROVE_COMMENTS = true;

var SITE_NAME = "techjournal";
var SESSION_DAYS = 30;
var COMMENT_COOLDOWN_MS = 20 * 1000;
var MAX_URLS_PER_COMMENT = 2;
var MAX_COMMENT_WORDS = 300;
var MAX_COMMENT_CHARS = 3000;
var ALLOWED_REACTIONS = ["👍", "👎", "🔥", "💡", "👏", "🚀", "❤️", "🧠", "⚡"];

var BLOCKED_EMAIL_DOMAINS = {
  "example.com": true,
  "example.org": true,
  "example.net": true,
  "test.com": true,
  "mailinator.com": true,
  "guerrillamail.com": true,
  "guerrillamail.info": true,
  "10minutemail.com": true,
  "yopmail.com": true,
  "temp-mail.org": true,
  "tempmail.com": true,
  "tempmailo.com": true,
  "trashmail.com": true,
  "trashmail.net": true,
  "throwawaymail.com": true,
  "sharklasers.com": true,
  "getnada.com": true,
  "dispostable.com": true,
  "fakeinbox.com": true,
  "maildrop.cc": true
};

function getSpreadsheet_() {
  return SHEET_ID
    ? SpreadsheetApp.openById(SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSubscriberHeaders_(subSheet) {
  if (subSheet.getLastRow() === 0) {
    subSheet.appendRow([
      "Email",
      "Name",
      "Focus Track",
      "Subscribed At",
      "Source",
      "Status"
    ]);
    subSheet.setFrozenRows(1);
    return;
  }
  var lastCol = subSheet.getLastColumn();
  var hdrRow = subSheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var lower = hdrRow.map(function (c) {
    return String(c || "").trim().toLowerCase();
  });
  if (lower.indexOf("status") === -1) {
    lastCol += 1;
    subSheet.getRange(1, lastCol).setValue("Status");
  }
}

function getSubscribersSheet_(ss) {
  var named = ss.getSheetByName("Subscribers");
  if (named) {
    ensureSubscriberHeaders_(named);
    return named;
  }
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getName();
    if (
      n !== "Comments" &&
      n !== "MemberAuth" &&
      n !== "MemberAccounts" &&
      n !== "Reactions"
    ) {
      ensureSubscriberHeaders_(sheets[i]);
      return sheets[i];
    }
  }
  return getOrCreateSheet_(ss, "Subscribers", [
    "Email",
    "Name",
    "Focus Track",
    "Subscribed At",
    "Source",
    "Status"
  ]);
}

function getCommentsSheet_(ss) {
  var sheet = getOrCreateSheet_(ss, "Comments", [
    "Id",
    "Slug",
    "AuthorName",
    "Email",
    "Body",
    "CreatedAt",
    "Approved",
    "ParentId"
  ]);
  if (sheet.getLastRow() >= 1 && String(sheet.getRange(1, 8).getValue() || "").trim() === "") {
    sheet.getRange(1, 8).setValue("ParentId");
  }
  return sheet;
}

function getMemberAuthSheet_(ss) {
  var sheet = getOrCreateSheet_(ss, "MemberAuth", [
    "Email",         // 1 (col A)
    "Name",          // 2 (col B)
    "TokenHash",     // 3 (col C)
    "ExpiresAt",     // 4 (col D)
    "LastCommentAt", // 5 (col E)
    "UpdatedAt",     // 6 (col F)
    "PassHash"       // 7 (col G)
  ]);
  if (sheet.getLastRow() >= 1) {
    var lastCol = sheet.getLastColumn();
    if (lastCol < 7 || String(sheet.getRange(1, 7).getValue() || "").trim() === "") {
      sheet.getRange(1, 7).setValue("PassHash");
    }
  }
  return sheet;
}

function getReactionsSheet_(ss) {
  return getOrCreateSheet_(ss, "Reactions", [
    "CommentId",
    "Slug",
    "ActorKey",
    "Emoji",
    "UpdatedAt"
  ]);
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeEmail_(raw) {
  return String(raw || "").trim().toLowerCase();
}

function isValidRealEmail_(email) {
  if (!email || email.length > 254) {
    return { ok: false, message: "Please enter a valid email address." };
  }
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) {
    return { ok: false, message: "Please enter a valid email address." };
  }
  var parts = email.split("@");
  var domain = parts[1] || "";
  if (BLOCKED_EMAIL_DOMAINS[domain]) {
    return {
      ok: false,
      message: "Disposable or placeholder email addresses are not allowed. Use a real email address."
    };
  }
  return { ok: true };
}

function normalizeSlug_(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^\\/+|\\/+$/g, "")
    .replace(/[^a-z0-9\\-_/]/g, "")
    .slice(0, 160);
}

function normalizeCommentId_(raw) {
  return String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9\\-_]/g, "")
    .slice(0, 48);
}

function cleanText_(raw, maxLen) {
  return String(raw || "")
    .replace(/[<>]/g, "")
    .replace(/\\r\\n/g, "\\n")
    .trim()
    .slice(0, maxLen || MAX_COMMENT_CHARS);
}

function cleanOptionalName_(rawName) {
  var cleaned = cleanText_(rawName || "", 80);
  if (cleaned === "—" || cleaned === "-" || /@/.test(cleaned)) {
    return "";
  }
  return cleaned;
}

function countWords_(raw) {
  var trimmed = String(raw || "").trim();
  return trimmed ? trimmed.split(/\\s+/).length : 0;
}

function countUrls_(raw) {
  var matches = String(raw || "").match(/https?:\\/\\/[^\\s]+/gi);
  return matches ? matches.length : 0;
}

function sha256Hex_(input) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(input || ""),
    Utilities.Charset.UTF_8
  );
  var hex = [];
  for (var i = 0; i < digest.length; i++) {
    var b = (digest[i] < 0 ? digest[i] + 256 : digest[i]).toString(16);
    hex.push(b.length === 1 ? "0" + b : b);
  }
  return hex.join("");
}

function safeEqual_(a, b) {
  var strA = String(a || "");
  var strB = String(b || "");
  if (!strA || strA.length !== strB.length) return false;
  var diff = 0;
  for (var i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

function hashPasscode_(email, rawPasscode) {
  return sha256Hex_("tj-pass-v3:" + normalizeEmail_(email) + ":" + String(rawPasscode || "").trim());
}

function generateReadableToken_() {
  var raw = Utilities.getUuid().replace(/-/g, "").toUpperCase();
  return "TJ-" + raw.slice(0, 4) + "-" + raw.slice(4, 8);
}

function maskEmail_(email) {
  var parts = String(email || "").split("@");
  if (parts.length !== 2) return email;
  var local = parts[0];
  var prefix = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return prefix + "***@" + parts[1];
}

function getSubscriberColumns_(subSheet) {
  var rows = subSheet.getDataRange().getValues();
  if (!rows.length) {
    return {
      rows: [],
      startIdx: 1,
      emailCol: 0,
      nameCol: 1,
      deskCol: 2,
      subAtCol: 3,
      sourceCol: 4,
      statusCol: 5
    };
  }
  var hdr = rows[0].map(function (c) {
    return String(c || "").trim().toLowerCase();
  });
  function colIndex(name, fallback) {
    var idx = hdr.indexOf(name.toLowerCase());
    return idx !== -1 ? idx : fallback;
  }
  return {
    rows: rows,
    startIdx: hdr[0] === "email" || hdr.indexOf("email") !== -1 ? 1 : 0,
    emailCol: colIndex("email", 0),
    nameCol: colIndex("name", 1),
    deskCol: colIndex("focus track", 2),
    subAtCol: colIndex("subscribed at", 3),
    sourceCol: colIndex("source", 4),
    statusCol: colIndex("status", 5)
  };
}

function findSubscriber_(subSheet, email) {
  if (subSheet.getLastRow() === 0) return { found: false };
  var meta = getSubscriberColumns_(subSheet);
  for (var i = meta.startIdx; i < meta.rows.length; i++) {
    var rowEmail = normalizeEmail_(meta.rows[i][meta.emailCol]);
    if (rowEmail === email) {
      var rawName = cleanOptionalName_(meta.rows[i][meta.nameCol]);
      var rawStatus = String(meta.rows[i][meta.statusCol] || "").trim().toUpperCase();
      return {
        found: true,
        rowNumber: i + 1,
        name: rawName,
        status: rawStatus || "ACTIVE",
        meta: meta
      };
    }
  }
  return { found: false, meta: meta };
}

function upsertSubscriberRow_(subSheet, email, name, desk, subscribedAt, source) {
  var existing = findSubscriber_(subSheet, email);
  var meta = existing.meta || getSubscriberColumns_(subSheet);
  if (existing.found) {
    var rn = existing.rowNumber;
    if (name) subSheet.getRange(rn, meta.nameCol + 1).setValue(name);
    if (desk) subSheet.getRange(rn, meta.deskCol + 1).setValue(desk);
    if (meta.statusCol >= 0) {
      subSheet.getRange(rn, meta.statusCol + 1).setValue("ACTIVE");
    }
    return { rowNumber: rn, alreadySubscribed: true, name: name || existing.name || "" };
  }
  var row = [];
  var maxCol = Math.max(5, meta.statusCol);
  for (var c = 0; c <= maxCol; c++) row.push("");
  row[meta.emailCol] = email;
  row[meta.nameCol] = name || "—";
  row[meta.deskCol] = desk || "All Desks";
  row[meta.subAtCol] = subscribedAt || new Date().toISOString();
  row[meta.sourceCol] = source || "";
  if (meta.statusCol >= 0) row[meta.statusCol] = "ACTIVE";
  subSheet.appendRow(row);
  return { rowNumber: subSheet.getLastRow(), alreadySubscribed: false, name: name || "" };
}

function findAuthByEmail_(authSheet, email) {
  var rows = authSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (normalizeEmail_(rows[i][0]) === email) {
      return { rowNumber: i + 1, values: rows[i] };
    }
  }
  return null;
}

function findAuthByToken_(authSheet, token) {
  var tokenHash = sha256Hex_(String(token || "").trim());
  var rows = authSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][2] || "") === tokenHash) {
      return { rowNumber: i + 1, values: rows[i] };
    }
  }
  return null;
}

/**
 * Issues a 30-day session token.
 * If newPasscode is passed: hashes and stores it in PassHash (col 7).
 * If preserveExistingPass is true and existing PassHash exists: keeps existing PassHash.
 * Otherwise generates a readable TJ-XXXX-XXXX token and stores its hash in PassHash + TokenHash.
 */
function issueMemberSession_(authSheet, email, displayName, newPasscode, preserveExistingPass) {
  var existing = findAuthByEmail_(authSheet, email);
  var existingName = existing ? cleanOptionalName_(existing.values[1]) : "";
  var existingPassHash = existing ? String(existing.values[6] || "").trim() : "";
  var lastCommentAt = existing ? Number(existing.values[4] || 0) : 0;

  var finalName = cleanOptionalName_(displayName) || existingName || email.split("@")[0];
  var expiresAtMs = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  var nowIso = new Date().toISOString();

  var cleanPass = String(newPasscode || "").trim();
  var generatedToken = "";
  var finalPassHash = "";
  var sessionToken = "";

  if (cleanPass) {
    finalPassHash = hashPasscode_(email, cleanPass);
    sessionToken = Utilities.getUuid() + "-" + Utilities.getUuid();
  } else if (preserveExistingPass && existingPassHash) {
    finalPassHash = existingPassHash;
    sessionToken = Utilities.getUuid() + "-" + Utilities.getUuid();
  } else {
    generatedToken = generateReadableToken_();
    finalPassHash = hashPasscode_(email, generatedToken);
    sessionToken = generatedToken;
  }

  var tokenHash = sha256Hex_(sessionToken);
  var rowVals = [email, finalName, tokenHash, expiresAtMs, lastCommentAt, nowIso, finalPassHash];

  if (existing) {
    authSheet.getRange(existing.rowNumber, 1, 1, 7).setValues([rowVals]);
  } else {
    authSheet.appendRow(rowVals);
  }
  SpreadsheetApp.flush();

  return {
    token: sessionToken,
    generatedToken: generatedToken,
    hasPasscode: Boolean(cleanPass || existingPassHash),
    name: finalName,
    emailHint: maskEmail_(email),
    expiresAt: new Date(expiresAtMs).toISOString()
  };
}

function normalizeActorId_(raw) {
  return String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9\\-_]/g, "")
    .slice(0, 64);
}

function isAllowedReaction_(emoji) {
  return ALLOWED_REACTIONS.indexOf(String(emoji || "").trim()) !== -1;
}

function computeReactionsMap_(ss, slug, actorKey) {
  var counts = {};
  var mine = {};
  var rSheet = ss.getSheetByName("Reactions");
  if (!rSheet || rSheet.getLastRow() <= 1) {
    return { counts: counts, mine: mine };
  }
  var rows = rSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var rowSlug = normalizeSlug_(rows[i][1]);
    if (slug && rowSlug !== slug) continue;
    var cid = normalizeCommentId_(rows[i][0]);
    var rowActor = String(rows[i][2] || "").trim();
    var emoji = String(rows[i][3] || "").trim();
    if (!cid || !isAllowedReaction_(emoji)) continue;
    if (!counts[cid]) counts[cid] = {};
    counts[cid][emoji] = (counts[cid][emoji] || 0) + 1;
    if (actorKey && rowActor === actorKey) {
      if (!mine[cid]) mine[cid] = [];
      if (mine[cid].indexOf(emoji) === -1) mine[cid].push(emoji);
    }
  }
  return { counts: counts, mine: mine };
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || "").trim().toLowerCase();

  if (action === "comments") {
    var slug = normalizeSlug_(params.slug || "");
    if (!slug) {
      return jsonOut_({
        ok: false,
        mode: "comments-v3",
        authMode: "token",
        message: "Missing article slug."
      });
    }

    var clientId = normalizeActorId_(params.clientId || "");
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName("Comments");
    var reactData = computeReactionsMap_(ss, slug, clientId);
    var comments = [];
    if (sheet && sheet.getLastRow() > 1) {
      var rows = sheet.getDataRange().getValues();
      for (var i = 1; i < rows.length; i++) {
        var rowSlug = normalizeSlug_(rows[i][1]);
        var approvedVal = rows[i][6];
        var isApproved =
          approvedVal === true ||
          String(approvedVal || "").trim().toUpperCase() === "TRUE";
        if (rowSlug === slug && isApproved) {
          var cid = String(rows[i][0] || "cmt-" + i);
          comments.push({
            id: cid,
            slug: rowSlug,
            parentId: normalizeCommentId_(rows[i][7]),
            authorName: String(rows[i][2] || "Subscriber"),
            body: String(rows[i][4] || ""),
            createdAt:
              rows[i][5] instanceof Date
                ? rows[i][5].toISOString()
                : String(rows[i][5] || ""),
            reactions: reactData.counts[cid] || {},
            myReactions: reactData.mine[cid] || []
          });
        }
      }
    }

    return jsonOut_({
      ok: true,
      mode: "comments-v3",
      authMode: "token",
      autoApprove: AUTO_APPROVE_COMMENTS,
      slug: slug,
      comments: comments
    });
  }

  return jsonOut_({
    ok: true,
    status: "ok",
    mode: "comments-v3",
    authMode: "token",
    service: "techjournal subscriber newsletter & passcode/token discussion"
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var rawBody = (e && e.postData && e.postData.contents) || "{}";
    var data = JSON.parse(rawBody);
    var action = String(data.action || "subscribe").trim().toLowerCase();
    var ss = getSpreadsheet_();
    var subSheet = getSubscribersSheet_(ss);

    // 1. SUBSCRIBE & ISSUE PASSCODE / COMMENT TOKEN (no MailApp required)
    if (action === "subscribe") {
      var subEmail = normalizeEmail_(data.email);
      var emailCheck = isValidRealEmail_(subEmail);
      if (!emailCheck.ok) {
        return jsonOut_({ ok: false, message: emailCheck.message });
      }

      var existingSub = findSubscriber_(subSheet, subEmail);
      if (existingSub.found && existingSub.status === "SUSPENDED") {
        return jsonOut_({
          ok: false,
          code: "SUSPENDED",
          message: "This email account has been suspended by moderation."
        });
      }

      var rawPass = String(data.passcode || data.password || data.token || "").trim();
      if (rawPass && (rawPass.length < 4 || rawPass.length > 128)) {
        return jsonOut_({
          ok: false,
          message: "Passcode / comment token must be at least 4 characters (or leave blank to auto-generate one)."
        });
      }

      var subName = cleanOptionalName_(data.name || "");
      var subDesk = cleanText_(data.desk || "All Desks", 60) || "All Desks";
      var subSource = cleanText_(data.source || "", 120);
      var subAt = data.subscribedAt || new Date().toISOString();

      var upserted = upsertSubscriberRow_(
        subSheet,
        subEmail,
        subName,
        subDesk,
        subAt,
        subSource
      );

      var authSheet = getMemberAuthSheet_(ss);
      var session = issueMemberSession_(
        authSheet,
        subEmail,
        subName || upserted.name || existingSub.name || "",
        rawPass,
        !rawPass && upserted.alreadySubscribed
      );

      var msg = session.generatedToken
        ? "Subscribed " + subEmail + "! Your comment token is " + session.generatedToken + " (unlocked for this browser)."
        : upserted.alreadySubscribed
          ? "Welcome back, " + subEmail + "! Your subscriber passcode and comment session are active."
          : "Subscribed " + subEmail + "! Your passcode and comment session are now active.";

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        authMode: "token",
        alreadySubscribed: upserted.alreadySubscribed,
        token: session.token,
        generatedToken: session.generatedToken,
        name: session.name,
        emailHint: session.emailHint,
        expiresAt: session.expiresAt,
        message: msg
      });
    }

    // 2. UNLOCK COMMENTING VIA EMAIL + PASSCODE/TOKEN, OR VIA RAW COMMENT TOKEN
    if (action === "request_token" || action === "member_login") {
      var lookupEmail = normalizeEmail_(data.email || "");
      var inputPassOrToken = String(data.passcode || data.password || data.token || "").trim();
      var reqAuthSheet = getMemberAuthSheet_(ss);

      // Allow unlocking directly with a raw issued token (e.g. TJ-XXXX-XXXX) if email was omitted
      if (!lookupEmail && inputPassOrToken) {
        var rawTokenRow = findAuthByToken_(reqAuthSheet, inputPassOrToken);
        if (rawTokenRow) {
          lookupEmail = normalizeEmail_(rawTokenRow.values[0]);
        }
      }

      var lookupCheck = isValidRealEmail_(lookupEmail);
      if (!lookupCheck.ok) {
        return jsonOut_({
          ok: false,
          message: "Enter your subscribed email address (or paste a valid comment token)."
        });
      }

      var subRecord = findSubscriber_(subSheet, lookupEmail);
      if (!subRecord.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "That email is not subscribed yet. Subscribe to the newsletter first to create a passcode or comment token."
        });
      }
      if (subRecord.status === "SUSPENDED") {
        return jsonOut_({
          ok: false,
          code: "SUSPENDED",
          message: "Your commenting privileges have been suspended by moderation."
        });
      }

      var existingAuth = findAuthByEmail_(reqAuthSheet, lookupEmail);
      var existingPassHash = existingAuth ? String(existingAuth.values[6] || "").trim() : "";
      var existingTokenHash = existingAuth ? String(existingAuth.values[2] || "").trim() : "";

      if (existingPassHash) {
        if (!inputPassOrToken) {
          return jsonOut_({
            ok: false,
            code: "PASSCODE_REQUIRED",
            message: "Enter your subscriber passcode or comment token (or click 'Reset Passcode / Token' below)."
          });
        }
        var candidatePassHash = hashPasscode_(lookupEmail, inputPassOrToken);
        var candidateTokenHash = sha256Hex_(inputPassOrToken);
        var passMatched = safeEqual_(candidatePassHash, existingPassHash);
        var tokenMatched = Boolean(existingTokenHash) && safeEqual_(candidateTokenHash, existingTokenHash);
        if (!passMatched && !tokenMatched) {
          return jsonOut_({
            ok: false,
            code: "INVALID_PASSCODE",
            message: "Incorrect passcode or token. Click 'Reset Passcode / Token' to set a new one."
          });
        }
        var verifiedSession = issueMemberSession_(reqAuthSheet, lookupEmail, subRecord.name || "", "", true);
        return jsonOut_({
          ok: true,
          mode: "comments-v3",
          authMode: "token",
          token: verifiedSession.token,
          name: verifiedSession.name,
          emailHint: verifiedSession.emailHint,
          expiresAt: verifiedSession.expiresAt,
          message: "Commenting unlocked! You can now post comments and replies."
        });
      }

      // Legacy subscriber without a PassHash yet: let them set one or issue a fresh token
      if (inputPassOrToken && (inputPassOrToken.length < 4 || inputPassOrToken.length > 128)) {
        return jsonOut_({
          ok: false,
          message: "Passcode / token must be at least 4 characters."
        });
      }

      var firstSession = issueMemberSession_(reqAuthSheet, lookupEmail, subRecord.name || "", inputPassOrToken, false);
      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        authMode: "token",
        token: firstSession.token,
        generatedToken: firstSession.generatedToken,
        name: firstSession.name,
        emailHint: firstSession.emailHint,
        expiresAt: firstSession.expiresAt,
        message: firstSession.generatedToken
          ? "Comment token issued: " + firstSession.generatedToken + " — commenting unlocked!"
          : "Passcode saved and commenting unlocked!"
      });
    }

    // 3. SELF-SERVICE RESET PASSCODE / COMMENT TOKEN (verified against active Subscribers list, no MailApp needed)
    if (action === "reset_token" || action === "reset_passcode") {
      var resetEmail = normalizeEmail_(data.email || "");
      var resetCheck = isValidRealEmail_(resetEmail);
      if (!resetCheck.ok) {
        return jsonOut_({ ok: false, message: "Enter your subscribed email address to reset." });
      }

      var resetSub = findSubscriber_(subSheet, resetEmail);
      if (!resetSub.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "That email is not subscribed yet. Subscribe first to receive a comment token."
        });
      }
      if (resetSub.status === "SUSPENDED") {
        return jsonOut_({
          ok: false,
          code: "SUSPENDED",
          message: "Your commenting privileges have been suspended by moderation."
        });
      }

      var newPass = String(data.newPasscode || data.passcode || data.password || data.token || "").trim();
      if (newPass && (newPass.length < 4 || newPass.length > 128)) {
        return jsonOut_({
          ok: false,
          message: "New passcode / token must be at least 4 characters (or leave blank to generate a new token)."
        });
      }

      var resetAuthSheet = getMemberAuthSheet_(ss);
      var resetSession = issueMemberSession_(resetAuthSheet, resetEmail, resetSub.name || "", newPass, false);

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        authMode: "token",
        reset: true,
        token: resetSession.token,
        generatedToken: resetSession.generatedToken,
        name: resetSession.name,
        emailHint: resetSession.emailHint,
        expiresAt: resetSession.expiresAt,
        message: resetSession.generatedToken
          ? "New comment token generated: " + resetSession.generatedToken + " — old token revoked."
          : "Passcode / token updated and old sessions revoked. Commenting unlocked!"
      });
    }

    // 4. POST COMMENT OR REPLY (SUBSCRIBER TOKEN REQUIRED)
    if (action === "post_comment") {
      var sessionToken = String(data.token || "").trim();
      var postSlug = normalizeSlug_(data.slug || "");
      var postBody = cleanText_(data.body || "", MAX_COMMENT_CHARS);
      var requestedName = cleanOptionalName_(data.name || "");
      var parentId = normalizeCommentId_(data.parentId || "");

      if (!sessionToken || !postSlug) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Unlock commenting with your subscriber passcode or token first."
        });
      }
      if (!postBody || postBody.length < 2) {
        return jsonOut_({
          ok: false,
          message: "Please write a comment before posting."
        });
      }
      if (countWords_(postBody) > MAX_COMMENT_WORDS) {
        return jsonOut_({
          ok: false,
          message: "Comments are limited to " + MAX_COMMENT_WORDS + " words."
        });
      }
      if (countUrls_(postBody) > MAX_URLS_PER_COMMENT) {
        return jsonOut_({
          ok: false,
          message: "Comments cannot contain more than " + MAX_URLS_PER_COMMENT + " links."
        });
      }

      var cAuthSheet = getMemberAuthSheet_(ss);
      var tokenRow = findAuthByToken_(cAuthSheet, sessionToken);
      if (!tokenRow) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your comment token expired. Unlock again with your email and passcode/token."
        });
      }

      var tokenExp = Number(tokenRow.values[3] || 0);
      var memberEmail = normalizeEmail_(tokenRow.values[0]);
      if (!tokenExp || Date.now() > tokenExp) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your comment token expired. Unlock again with your email and passcode/token."
        });
      }

      var activeSub = findSubscriber_(subSheet, memberEmail);
      if (!activeSub.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "An active newsletter subscription is required to comment."
        });
      }
      if (activeSub.status === "SUSPENDED") {
        return jsonOut_({
          ok: false,
          code: "SUSPENDED",
          message: "This subscriber account has been suspended by moderation."
        });
      }

      var lastCommentAt = Number(tokenRow.values[4] || 0);
      if (lastCommentAt && Date.now() - lastCommentAt < COMMENT_COOLDOWN_MS) {
        var cWait = Math.ceil((COMMENT_COOLDOWN_MS - (Date.now() - lastCommentAt)) / 1000);
        return jsonOut_({
          ok: false,
          message: "Slow down — please wait " + cWait + "s before posting another comment."
        });
      }

      var finalAuthor =
        cleanOptionalName_(tokenRow.values[1]) ||
        activeSub.name ||
        memberEmail.split("@")[0] ||
        "Subscriber";
      if (requestedName && requestedName.length >= 2) {
        finalAuthor = requestedName;
      }

      var commentId = "cmt-" + Utilities.getUuid().slice(0, 8);
      var createdAt = new Date().toISOString();
      var commentsSheet = getCommentsSheet_(ss);
      var cRows = commentsSheet.getDataRange().getValues();

      if (parentId) {
        var parentFound = false;
        for (var pIdx = 1; pIdx < cRows.length; pIdx++) {
          if (
            String(cRows[pIdx][0] || "").trim() === parentId &&
            normalizeSlug_(cRows[pIdx][1]) === postSlug
          ) {
            parentFound = true;
            break;
          }
        }
        if (!parentFound) {
          parentId = "";
        }
      }

      for (var dIdx = Math.max(1, cRows.length - 15); dIdx < cRows.length; dIdx++) {
        if (
          normalizeSlug_(cRows[dIdx][1]) === postSlug &&
          normalizeEmail_(cRows[dIdx][3]) === memberEmail &&
          String(cRows[dIdx][4] || "").trim() === postBody
        ) {
          return jsonOut_({
            ok: false,
            message: "Duplicate comment detected on this article."
          });
        }
      }

      commentsSheet.appendRow([
        commentId,
        postSlug,
        finalAuthor,
        memberEmail,
        postBody,
        createdAt,
        AUTO_APPROVE_COMMENTS ? "TRUE" : "FALSE",
        parentId
      ]);

      cAuthSheet.getRange(tokenRow.rowNumber, 2).setValue(finalAuthor);
      cAuthSheet.getRange(tokenRow.rowNumber, 5, 1, 2).setValues([[Date.now(), createdAt]]);
      SpreadsheetApp.flush();

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        approved: AUTO_APPROVE_COMMENTS,
        comment: {
          id: commentId,
          slug: postSlug,
          parentId: parentId,
          authorName: finalAuthor,
          body: postBody,
          createdAt: createdAt,
          reactions: {},
          myReactions: []
        },
        message: AUTO_APPROVE_COMMENTS
          ? (parentId ? "Reply published." : "Comment published.")
          : "Comment submitted for editorial moderation."
      });
    }

    // 5. REACT TO COMMENT (Thumb / Emoji)
    if (action === "react_comment") {
      var rSlug = normalizeSlug_(data.slug || "");
      var rCommentId = normalizeCommentId_(data.commentId || "");
      var rEmoji = String(data.emoji || "").trim();
      var rActorKey = normalizeActorId_(data.clientId || "");

      if (!rActorKey && data.token) {
        var rAuthRow = findAuthByToken_(getMemberAuthSheet_(ss), String(data.token || "").trim());
        if (rAuthRow) {
          rActorKey = "mbr-" + sha256Hex_(normalizeEmail_(rAuthRow.values[0])).slice(0, 16);
        }
      }

      if (!rSlug || !rCommentId || !isAllowedReaction_(rEmoji) || !rActorKey) {
        return jsonOut_({
          ok: false,
          message: "Invalid comment reaction request."
        });
      }

      var rCommentsSheet = getCommentsSheet_(ss);
      var rcRows = rCommentsSheet.getDataRange().getValues();
      var targetExists = false;
      for (var rc = 1; rc < rcRows.length; rc++) {
        if (
          String(rcRows[rc][0] || "").trim() === rCommentId &&
          normalizeSlug_(rcRows[rc][1]) === rSlug
        ) {
          targetExists = true;
          break;
        }
      }
      if (!targetExists) {
        return jsonOut_({ ok: false, message: "Comment not found." });
      }

      var rSheet = getReactionsSheet_(ss);
      var rRows = rSheet.getDataRange().getValues();
      var oppositeEmoji = rEmoji === "👍" ? "👎" : (rEmoji === "👎" ? "👍" : "");
      var alreadyActive = false;
      var rowsToDelete = [];

      for (var ri = 1; ri < rRows.length; ri++) {
        if (
          normalizeCommentId_(rRows[ri][0]) === rCommentId &&
          String(rRows[ri][2] || "").trim() === rActorKey
        ) {
          var rowEmoji = String(rRows[ri][3] || "").trim();
          if (rowEmoji === rEmoji) {
            alreadyActive = true;
            rowsToDelete.push(ri + 1);
          } else if (oppositeEmoji && rowEmoji === oppositeEmoji) {
            rowsToDelete.push(ri + 1);
          }
        }
      }

      for (var di = rowsToDelete.length - 1; di >= 0; di--) {
        rSheet.deleteRow(rowsToDelete[di]);
      }

      if (!alreadyActive) {
        rSheet.appendRow([
          rCommentId,
          rSlug,
          rActorKey,
          rEmoji,
          new Date().toISOString()
        ]);
      }
      SpreadsheetApp.flush();

      var updatedReactions = computeReactionsMap_(ss, rSlug, rActorKey);
      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        commentId: rCommentId,
        reactions: updatedReactions.counts[rCommentId] || {},
        myReactions: updatedReactions.mine[rCommentId] || []
      });
    }

    // 6. REMOVE SUBSCRIPTION / COMMENT TOKEN (authenticated via active session token)
    if (action === "remove_account") {
      var delToken = String(data.token || "").trim();
      if (!delToken) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Unlock commenting first to remove your subscription."
        });
      }

      var delAuthSheet = getMemberAuthSheet_(ss);
      var delRow = findAuthByToken_(delAuthSheet, delToken);
      if (!delRow || !Number(delRow.values[3] || 0) || Date.now() > Number(delRow.values[3] || 0)) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your comment token expired. Unlock again to remove your subscription."
        });
      }

      var delEmail = normalizeEmail_(delRow.values[0]);

      if (subSheet.getLastRow() > 0) {
        var meta = getSubscriberColumns_(subSheet);
        for (var si = meta.rows.length - 1; si >= meta.startIdx; si--) {
          if (normalizeEmail_(meta.rows[si][meta.emailCol]) === delEmail) {
            subSheet.deleteRow(si + 1);
          }
        }
      }

      var authRows = delAuthSheet.getDataRange().getValues();
      for (var ai = authRows.length - 1; ai >= 1; ai--) {
        if (normalizeEmail_(authRows[ai][0]) === delEmail) {
          delAuthSheet.deleteRow(ai + 1);
        }
      }

      var cmtSheet = ss.getSheetByName("Comments");
      if (cmtSheet && cmtSheet.getLastRow() > 1) {
        var cmRows = cmtSheet.getDataRange().getValues();
        for (var ci = 1; ci < cmRows.length; ci++) {
          if (normalizeEmail_(cmRows[ci][3]) === delEmail) {
            cmtSheet.getRange(ci + 1, 4).setValue("");
          }
        }
      }

      SpreadsheetApp.flush();
      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        removed: true,
        message: "Your newsletter subscription and comment token have been removed."
      });
    }

    // 7. SIGN OUT / REVOKE COMMENT TOKEN
    if (action === "sign_out") {
      var outToken = String(data.token || "").trim();
      if (outToken) {
        var sAuthSheet = getMemberAuthSheet_(ss);
        var outRow = findAuthByToken_(sAuthSheet, outToken);
        if (outRow) {
          sAuthSheet.getRange(outRow.rowNumber, 3, 1, 2).setValues([["", 0]]);
          SpreadsheetApp.flush();
        }
      }
      return jsonOut_({ ok: true, mode: "comments-v3" });
    }

    return jsonOut_({
      ok: false,
      message: "Unknown action: " + action
    });
  } catch (err) {
    return jsonOut_({
      ok: false,
      message: err && err.message ? err.message : "Apps Script execution failed."
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Optional quick check inside the Apps Script editor (Run -> verifySheetConnection).
 * Requires Google Sheets permission only.
 */
function verifySheetConnection() {
  var ss = getSpreadsheet_();
  getSubscribersSheet_(ss);
  getMemberAuthSheet_(ss);
  getCommentsSheet_(ss);
  getReactionsSheet_(ss);
  Logger.log("Connected to spreadsheet: " + ss.getName());
}
`;

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  '10minutemail.com',
  'yopmail.com',
  'temp-mail.org',
  'tempmail.com',
  'tempmailo.com',
  'trashmail.com',
  'trashmail.net',
  'throwawaymail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'fakeinbox.com',
  'maildrop.cc',
]);

export function validateRealEmailInput(rawEmail: string): string | null {
  const email = rawEmail.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return 'Please enter a valid email address.';
  }
  const domain = email.split('@')[1] || '';
  if (BLOCKED_EMAIL_DOMAINS.has(domain)) {
    return 'Disposable or placeholder email addresses are not allowed. Use a real email address.';
  }
  return null;
}

export function validateDisplayNameInput(rawName: string): string | null {
  const clean = rawName.trim();
  if (clean.length < 2) {
    return 'Please enter your full name or display handle (at least 2 characters).';
  }
  if (/@/.test(clean)) {
    return 'Display name cannot look like an email address.';
  }
  return null;
}


export function getEnvWebhookUrl(): string {
  const raw = import.meta.env.VITE_NEWSLETTER_WEBHOOK_URL;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function loadSavedWebhookUrl(): string {
  const envUrl = getEnvWebhookUrl();
  if (envUrl) return envUrl;
  try {
    const saved = (localStorage.getItem(WEBHOOK_STORAGE_KEY) || '').trim();
    if (saved) {
      if (saved === PREVIOUS_DEFAULT_WEBHOOK_URL) {
        localStorage.setItem(WEBHOOK_STORAGE_KEY, DEFAULT_NEWSLETTER_WEBHOOK_URL);
        return DEFAULT_NEWSLETTER_WEBHOOK_URL;
      }
      return saved;
    }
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

export function loadMemberSession(): MemberSession | null {
  try {
    const raw = JSON.parse(localStorage.getItem(MEMBER_SESSION_KEY) || 'null');
    if (!raw || typeof raw.token !== 'string' || !raw.token) return null;
    if (raw.expiresAt && Date.parse(raw.expiresAt) < Date.now()) {
      localStorage.removeItem(MEMBER_SESSION_KEY);
      return null;
    }
    return {
      token: raw.token,
      name: typeof raw.name === 'string' ? raw.name : '',
      emailHint: typeof raw.emailHint === 'string' ? raw.emailHint : '',
      expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : undefined,
    };
  } catch {
    return null;
  }
}

export function saveMemberSession(session: MemberSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(MEMBER_SESSION_KEY);
    } else {
      localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify(session));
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

export function normalizeAppsScriptUrl(url: string): string {
  const trimmed = url.trim();
  return trimmed.replace(
    /^(https:\/\/script\.google\.com\/macros)\/u\/\d+\/(s\/.+)$/i,
    '$1/$2'
  );
}

export function parseGoogleFormConfig(rawUrl: string): GoogleFormMapping | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (!parsed.hostname.includes('docs.google.com') || !parsed.pathname.includes('/forms/')) {
      return null;
    }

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

async function postAppsScriptJson<T>(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const cleanUrl = normalizeAppsScriptUrl(webhookUrl.trim());
  if (!isGoogleAppsScriptUrl(cleanUrl)) {
    throw new Error('Member accounts and comments require a Google Apps Script Web App (/exec) URL.');
  }
  const res = await fetch(cleanUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      'Unexpected response from Google Apps Script. Make sure Code.gs is deployed as a Web App.'
    );
  }
}

export async function pingAppsScriptHealth(
  webhookUrl: string
): Promise<{ ok: boolean; mode?: string; service?: string }> {
  const cleanUrl = normalizeAppsScriptUrl(webhookUrl.trim());
  const sep = cleanUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${cleanUrl}${sep}action=health`, { redirect: 'follow' });
  const data = (await res.json()) as { ok?: boolean; mode?: string; service?: string };
  return {
    ok: Boolean(data?.ok),
    mode: data?.mode,
    service: data?.service,
  };
}

export async function submitToSheetsWebhook(
  webhookUrl: string,
  payload: NewsletterPayload
): Promise<SubscribeWebhookResult> {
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
    return { ok: true };
  }

  if (isGoogleAppsScriptUrl(cleanUrl)) {
    const data = await postAppsScriptJson<SubscribeWebhookResult>(cleanUrl, {
      action: 'subscribe',
      ...payload,
    });
    if (data && data.ok === false) {
      throw new Error(data.message || 'Subscription failed.');
    }
    return data || { ok: true };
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
    return { ok: true };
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
    return { ok: true };
  }

  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      email: payload.email,
      name: payload.name,
      desk: payload.desk,
      subscribedAt: payload.subscribedAt,
      source: payload.source,
    }),
  });

  if (!res.ok) {
    throw new Error(`Sheets webhook returned HTTP ${res.status}.`);
  }
  return { ok: true };
}

export function getCommentClientId(): string {
  try {
    const existing = localStorage.getItem(COMMENT_CLIENT_ID_KEY) || '';
    if (/^[a-zA-Z0-9\-_]{8,64}$/.test(existing)) return existing;
    const generated = `vis-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(COMMENT_CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `vis-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function fetchArticleComments(
  webhookUrl: string,
  slug: string
): Promise<CommentsFetchResult> {
  const cleanUrl = normalizeAppsScriptUrl(webhookUrl.trim());
  if (!isGoogleAppsScriptUrl(cleanUrl)) {
    return { mode: 'legacy', autoApprove: true, comments: [] };
  }
  const clientId = getCommentClientId();
  const sep = cleanUrl.includes('?') ? '&' : '?';
  const res = await fetch(
    `${cleanUrl}${sep}action=comments&slug=${encodeURIComponent(slug)}&clientId=${encodeURIComponent(clientId)}`,
    { redirect: 'follow' }
  );
  const data = (await res.json()) as {
    mode?: string;
    autoApprove?: boolean;
    comments?: ArticleComment[];
  };
  if (!data || data.mode !== 'comments-v3') {
    return {
      mode: 'legacy',
      autoApprove: true,
      comments: Array.isArray(data?.comments) ? data.comments : [],
    };
  }
  return {
    mode: 'comments-v3',
    autoApprove: Boolean(data.autoApprove ?? true),
    comments: Array.isArray(data.comments) ? data.comments : [],
  };
}

export async function requestCommentToken(
  webhookUrl: string,
  email: string,
  passcode?: string
): Promise<{
  ok: boolean;
  code?: string;
  email?: string;
  token?: string;
  generatedToken?: string;
  name?: string;
  emailHint?: string;
  expiresAt?: string;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'request_token',
    email,
    passcode: passcode || '',
  });
}

export async function resetCommentToken(
  webhookUrl: string,
  email: string,
  newPasscode?: string
): Promise<{
  ok: boolean;
  code?: string;
  reset?: boolean;
  email?: string;
  token?: string;
  generatedToken?: string;
  name?: string;
  emailHint?: string;
  expiresAt?: string;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'reset_token',
    email,
    newPasscode: newPasscode || '',
  });
}

export async function postMemberComment(
  webhookUrl: string,
  input: { slug: string; token: string; name: string; body: string; parentId?: string }
): Promise<{
  ok: boolean;
  mode?: string;
  code?: string;
  approved?: boolean;
  comment?: ArticleComment;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'post_comment',
    slug: input.slug,
    token: input.token,
    name: input.name,
    body: input.body,
    parentId: input.parentId || '',
  });
}

export async function signOutMemberSession(
  webhookUrl: string,
  token: string
): Promise<void> {
  if (!token) return;
  try {
    await postAppsScriptJson(webhookUrl, { action: 'sign_out', token });
  } catch {
    // Best-effort revoke
  }
}

export async function reactToComment(
  webhookUrl: string,
  input: { slug: string; commentId: string; emoji: string; token?: string }
): Promise<{
  ok: boolean;
  commentId?: string;
  reactions?: Record<string, number>;
  myReactions?: string[];
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'react_comment',
    slug: input.slug,
    commentId: input.commentId,
    emoji: input.emoji,
    clientId: getCommentClientId(),
    token: input.token || '',
  });
}

export async function removeMemberAccount(
  webhookUrl: string,
  token: string
): Promise<{
  ok: boolean;
  code?: string;
  removed?: boolean;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'remove_account',
    token,
  });
}


