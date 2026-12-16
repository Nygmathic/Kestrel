export interface NewsletterPayload {
  email: string;
  name: string;
  desk: string;
  passcode?: string;
  subscribedAt: string;
  source: string;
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
  memberCode?: string;
}

export interface CommentsFetchResult {
  mode: 'comments-v3' | 'legacy';
  autoApprove: boolean;
  comments: ArticleComment[];
}

export interface SubscribeWebhookResult {
  ok?: boolean;
  alreadySubscribed?: boolean;
  token?: string;
  memberCode?: string;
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

export const APPS_SCRIPT_SNIPPET = `/**
 * techjournal Unified Google Apps Script Web App (Zero-MailApp Edition)
 * Handles:
 *   1. Field Dispatch Newsletter Subscriptions + instant Member Passcode generation (action: "subscribe")
 *   2. Subscriber Verification via Email + Member Passcode stored as SHA-256 hash (action: "member_login")
 *   3. Member-Only Article Comments stored in Google Sheets (GET ?action=comments&slug=..., POST action: "post_comment")
 *
 * Setup:
 *   - Paste into Extensions > Apps Script inside your Google Sheet (or script.google.com with SHEET_ID set).
 *   - No MailApp or email sending permission required — uses only SpreadsheetApp.
 *   - Deploy > Manage deployments -> Edit -> New version -> Deploy (Execute as: Me | Who has access: Anyone).
 */

// Optional: paste your Google Sheet ID between the quotes if deploying standalone at script.google.com.
// Leave empty "" if opened directly via Extensions > Apps Script inside the spreadsheet.
var SHEET_ID = "";

// Set to false if you prefer manual moderation in the "Comments" sheet (toggle Approved column TRUE/FALSE).
var AUTO_APPROVE_COMMENTS = true;

var SESSION_DAYS = 30;
var MAX_COMMENT_WORDS = 300;
var MAX_COMMENT_CHARS = 3000;
var ALLOWED_REACTIONS = ["👍", "👎", "🔥", "💡", "👏", "🚀", "❤️", "🧠", "⚡"];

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

function getSubscribersSheet_(ss) {
  var named = ss.getSheetByName("Subscribers");
  if (named) return named;
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getName();
    if (n !== "Comments" && n !== "MemberAuth" && n !== "Reactions") {
      return sheets[i];
    }
  }
  return getOrCreateSheet_(ss, "Subscribers", [
    "Email",
    "Name",
    "Focus Track",
    "Subscribed At",
    "Source"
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

function getAuthSheet_(ss) {
  return getOrCreateSheet_(ss, "MemberAuth", [
    "Email",
    "Name",
    "PasscodeHash",
    "PasscodeUpdatedAt",
    "TokenHash",
    "TokenExpiresAt",
    "UpdatedAt"
  ]);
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

function isValidEmail_(email) {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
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

function countWords_(raw) {
  var trimmed = String(raw || "").trim();
  return trimmed ? trimmed.split(/\\s+/).length : 0;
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

function maskEmail_(email) {
  var parts = String(email || "").split("@");
  if (parts.length !== 2) return email;
  var local = parts[0];
  var prefix = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return prefix + "***@" + parts[1];
}

function generateMemberCode_() {
  var u = Utilities.getUuid().replace(/-/g, "").toUpperCase();
  return "TJ-" + u.slice(0, 4) + "-" + u.slice(4, 8);
}

function findSubscriber_(subSheet, email) {
  var lastRow = subSheet.getLastRow();
  if (lastRow === 0) return { found: false };
  var rows = subSheet.getDataRange().getValues();
  if (!rows.length) return { found: false };

  var emailCol = 0;
  var nameCol = 1;
  var startIdx = 0;
  var headerRow = rows[0].map(function (c) {
    return String(c || "").trim().toLowerCase();
  });
  var detectedEmail = headerRow.indexOf("email");
  if (detectedEmail !== -1) {
    emailCol = detectedEmail;
    var detectedName = headerRow.indexOf("name");
    if (detectedName !== -1) nameCol = detectedName;
    startIdx = 1;
  } else if (headerRow[0] === "email" || headerRow[0] === "Email") {
    startIdx = 1;
  }

  for (var i = startIdx; i < rows.length; i++) {
    var rowEmail = normalizeEmail_(rows[i][emailCol]);
    if (rowEmail === email) {
      var rawName = String(rows[i][nameCol] || "").trim();
      if (rawName === "—" || rawName === "-") rawName = "";
      return { found: true, rowNumber: i + 1, name: rawName };
    }
  }
  return { found: false };
}

function findAuthRowByEmail_(authSheet, email) {
  var rows = authSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (normalizeEmail_(rows[i][0]) === email) {
      return { rowNumber: i + 1, values: rows[i] };
    }
  }
  return null;
}

function findAuthRowByToken_(authSheet, token) {
  var tokenHash = sha256Hex_(token);
  var rows = authSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][4] || "") === tokenHash) {
      return { rowNumber: i + 1, values: rows[i] };
    }
  }
  return null;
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
        authMode: "passcode",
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
      authMode: "passcode",
      autoApprove: AUTO_APPROVE_COMMENTS,
      slug: slug,
      comments: comments
    });
  }

  return jsonOut_({
    ok: true,
    status: "ok",
    mode: "comments-v3",
    authMode: "passcode",
    service: "techjournal newsletter & member comments"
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

    if (action === "subscribe") {
      var subEmail = normalizeEmail_(data.email);
      if (!isValidEmail_(subEmail)) {
        return jsonOut_({ ok: false, message: "Please enter a valid email address." });
      }
      if (subSheet.getLastRow() === 0) {
        subSheet.appendRow(["Email", "Name", "Focus Track", "Subscribed At", "Source"]);
      }

      var existingSub = findSubscriber_(subSheet, subEmail);
      if (existingSub.found) {
        return jsonOut_({
          ok: true,
          status: "ok",
          mode: "comments-v3",
          authMode: "passcode",
          alreadySubscribed: true,
          email: subEmail,
          message:
            subEmail +
            " is already subscribed. Sign in under Member Discussion with your email and Member Passcode to comment."
        });
      }

      var subName = cleanText_(data.name || "", 80);
      var subDesk = cleanText_(data.desk || "All Desks", 60) || "All Desks";
      subSheet.appendRow([
        subEmail,
        subName || "—",
        subDesk,
        data.subscribedAt || new Date().toISOString(),
        cleanText_(data.source || "", 120)
      ]);

      var requestedCode = String(data.passcode || "").trim();
      var memberCode = requestedCode.length >= 4 ? requestedCode : generateMemberCode_();
      var displayName = subName || subEmail.split("@")[0];
      var codeHash = sha256Hex_(subEmail + ":" + memberCode);
      var token = Utilities.getUuid() + "-" + Utilities.getUuid();
      var tokenHash = sha256Hex_(token);
      var tokenExpiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
      var nowIso = new Date().toISOString();

      var subAuthSheet = getAuthSheet_(ss);
      var existingAuth = findAuthRowByEmail_(subAuthSheet, subEmail);
      if (existingAuth) {
        subAuthSheet.getRange(existingAuth.rowNumber, 2, 1, 6).setValues([
          [displayName, codeHash, nowIso, tokenHash, tokenExpiresAt, nowIso]
        ]);
      } else {
        subAuthSheet.appendRow([
          subEmail,
          displayName,
          codeHash,
          nowIso,
          tokenHash,
          tokenExpiresAt,
          nowIso
        ]);
      }
      SpreadsheetApp.flush();

      return jsonOut_({
        ok: true,
        status: "ok",
        mode: "comments-v3",
        authMode: "passcode",
        alreadySubscribed: false,
        email: subEmail,
        row: subSheet.getLastRow(),
        token: token,
        memberCode: memberCode,
        name: displayName,
        emailHint: maskEmail_(subEmail),
        expiresAt: new Date(tokenExpiresAt).toISOString(),
        message:
          "Subscribed " +
          subEmail +
          "! Your commenting session is active — save your Member Passcode (" +
          memberCode +
          ") to sign in from other devices."
      });
    }

    if (action === "member_login") {
      var loginEmail = normalizeEmail_(data.email);
      var rawPasscode = String(data.passcode || "").trim();
      if (!isValidEmail_(loginEmail)) {
        return jsonOut_({ ok: false, message: "Enter a valid subscriber email address." });
      }

      var member = findSubscriber_(subSheet, loginEmail);
      if (!member.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message:
            "That email is not subscribed yet. Subscribe to the Field Dispatch below first to unlock commenting."
        });
      }

      var lAuthSheet = getAuthSheet_(ss);
      var lAuthRow = findAuthRowByEmail_(lAuthSheet, loginEmail);
      var existingHash = lAuthRow ? String(lAuthRow.values[2] || "").trim() : "";

      if (!existingHash) {
        if (rawPasscode.length < 4) {
          return jsonOut_({
            ok: false,
            code: "NEEDS_PASSCODE_SETUP",
            message:
              "Subscription confirmed! Choose a Member Passcode (at least 4 characters) above to activate your account for commenting."
          });
        }
        var newHash = sha256Hex_(loginEmail + ":" + rawPasscode);
        var newToken = Utilities.getUuid() + "-" + Utilities.getUuid();
        var newTokenHash = sha256Hex_(newToken);
        var newExp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
        var memberDisplay = member.name || loginEmail.split("@")[0];
        var setupIso = new Date().toISOString();

        if (lAuthRow) {
          lAuthSheet.getRange(lAuthRow.rowNumber, 2, 1, 6).setValues([
            [memberDisplay, newHash, setupIso, newTokenHash, newExp, setupIso]
          ]);
        } else {
          lAuthSheet.appendRow([
            loginEmail,
            memberDisplay,
            newHash,
            setupIso,
            newTokenHash,
            newExp,
            setupIso
          ]);
        }
        SpreadsheetApp.flush();

        return jsonOut_({
          ok: true,
          mode: "comments-v3",
          authMode: "passcode",
          createdPasscode: true,
          token: newToken,
          name: memberDisplay,
          emailHint: maskEmail_(loginEmail),
          expiresAt: new Date(newExp).toISOString(),
          message: "Member Passcode saved & verified! You can now post comments."
        });
      }

      if (!rawPasscode) {
        return jsonOut_({
          ok: false,
          code: "INVALID_PASSCODE",
          message: "Enter your Member Passcode to unlock commenting."
        });
      }

      var candidateHash = sha256Hex_(loginEmail + ":" + rawPasscode);
      if (candidateHash !== existingHash) {
        return jsonOut_({
          ok: false,
          code: "INVALID_PASSCODE",
          message: "Incorrect Member Passcode for that email."
        });
      }

      var verifiedToken = Utilities.getUuid() + "-" + Utilities.getUuid();
      var verifiedTokenHash = sha256Hex_(verifiedToken);
      var verifiedExp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
      var verifiedName =
        member.name || String(lAuthRow.values[1] || "") || loginEmail.split("@")[0];

      lAuthSheet.getRange(lAuthRow.rowNumber, 2).setValue(verifiedName);
      lAuthSheet.getRange(lAuthRow.rowNumber, 5, 1, 3).setValues([
        [verifiedTokenHash, verifiedExp, new Date().toISOString()]
      ]);
      SpreadsheetApp.flush();

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        authMode: "passcode",
        token: verifiedToken,
        name: verifiedName,
        emailHint: maskEmail_(loginEmail),
        expiresAt: new Date(verifiedExp).toISOString(),
        message: "Membership verified. You can now post comments."
      });
    }

    if (action === "post_comment") {
      var sessionToken = String(data.token || "").trim();
      var postSlug = normalizeSlug_(data.slug || "");
      var postBody = cleanText_(data.body || "", MAX_COMMENT_CHARS);
      var requestedName = cleanText_(data.name || "", 80);
      var parentId = normalizeCommentId_(data.parentId || "");

      if (!sessionToken || !postSlug) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Missing verified member session or article slug."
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

      var cAuthSheet = getAuthSheet_(ss);
      var tokenRow = findAuthRowByToken_(cAuthSheet, sessionToken);
      if (!tokenRow) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Please sign in with your subscriber email and Member Passcode."
        });
      }

      var tokenExp = Number(tokenRow.values[5] || 0);
      var memberEmail = normalizeEmail_(tokenRow.values[0]);
      if (!tokenExp || Date.now() > tokenExp) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Please sign in again."
        });
      }

      var activeSub = findSubscriber_(subSheet, memberEmail);
      if (!activeSub.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "Active newsletter subscription is required to post comments."
        });
      }

      var finalAuthor =
        requestedName ||
        activeSub.name ||
        String(tokenRow.values[1] || "") ||
        memberEmail.split("@")[0];
      var commentId = "cmt-" + Utilities.getUuid().slice(0, 8);
      var createdAt = new Date().toISOString();
      var commentsSheet = getCommentsSheet_(ss);

      if (parentId) {
        var cRows = commentsSheet.getDataRange().getValues();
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

      if (requestedName && requestedName !== String(tokenRow.values[1] || "")) {
        cAuthSheet.getRange(tokenRow.rowNumber, 2).setValue(requestedName);
      }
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

    if (action === "react_comment") {
      var rSlug = normalizeSlug_(data.slug || "");
      var rCommentId = normalizeCommentId_(data.commentId || "");
      var rEmoji = String(data.emoji || "").trim();
      var rActorKey = normalizeActorId_(data.clientId || "");

      if (!rActorKey && data.token) {
        var rAuthRow = findAuthRowByToken_(getAuthSheet_(ss), String(data.token || "").trim());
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
        return jsonOut_({
          ok: false,
          message: "Comment not found."
        });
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

    if (action === "change_passcode") {
      var cpToken = String(data.token || "").trim();
      var newPass = String(data.newPasscode || "").trim();
      if (!cpToken) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Please sign in first to change your unlock token."
        });
      }
      if (newPass.length < 4 || newPass.length > 64) {
        return jsonOut_({
          ok: false,
          message: "New unlock token must be between 4 and 64 characters."
        });
      }

      var cpAuthSheet = getAuthSheet_(ss);
      var cpRow = findAuthRowByToken_(cpAuthSheet, cpToken);
      if (!cpRow) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Please sign in again."
        });
      }
      var cpExp = Number(cpRow.values[5] || 0);
      var cpEmail = normalizeEmail_(cpRow.values[0]);
      if (!cpExp || Date.now() > cpExp) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Please sign in again."
        });
      }
      var cpSub = findSubscriber_(subSheet, cpEmail);
      if (!cpSub.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "Subscription record not found for this account."
        });
      }

      var cpNow = new Date().toISOString();
      var cpHash = sha256Hex_(cpEmail + ":" + newPass);
      cpAuthSheet.getRange(cpRow.rowNumber, 3, 1, 2).setValues([[cpHash, cpNow]]);
      cpAuthSheet.getRange(cpRow.rowNumber, 7).setValue(cpNow);
      SpreadsheetApp.flush();

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        memberCode: newPass,
        message: "Unlock token updated! Save your new token (" + newPass + ") for signing in on other devices."
      });
    }

    if (action === "reset_account") {
      var resetEmail = normalizeEmail_(data.email);
      var resetPass = String(data.newPasscode || "").trim();
      if (!isValidEmail_(resetEmail)) {
        return jsonOut_({
          ok: false,
          message: "Enter your subscribed email address to reset your account."
        });
      }
      if (resetPass.length < 4 || resetPass.length > 64) {
        return jsonOut_({
          ok: false,
          message: "Choose a new unlock token of at least 4 characters."
        });
      }

      var resetSub = findSubscriber_(subSheet, resetEmail);
      if (!resetSub.found) {
        return jsonOut_({
          ok: false,
          code: "NOT_SUBSCRIBED",
          message: "That email is not subscribed yet. Subscribe to the Field Dispatch below first."
        });
      }

      var rAuthSheet = getAuthSheet_(ss);
      var rAuthExisting = findAuthRowByEmail_(rAuthSheet, resetEmail);
      var resetDisplay =
        resetSub.name ||
        (rAuthExisting ? String(rAuthExisting.values[1] || "") : "") ||
        resetEmail.split("@")[0];
      var resetHash = sha256Hex_(resetEmail + ":" + resetPass);
      var resetToken = Utilities.getUuid() + "-" + Utilities.getUuid();
      var resetTokenHash = sha256Hex_(resetToken);
      var resetExp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
      var resetIso = new Date().toISOString();

      if (rAuthExisting) {
        rAuthSheet.getRange(rAuthExisting.rowNumber, 2, 1, 6).setValues([
          [resetDisplay, resetHash, resetIso, resetTokenHash, resetExp, resetIso]
        ]);
      } else {
        rAuthSheet.appendRow([
          resetEmail,
          resetDisplay,
          resetHash,
          resetIso,
          resetTokenHash,
          resetExp,
          resetIso
        ]);
      }
      SpreadsheetApp.flush();

      return jsonOut_({
        ok: true,
        mode: "comments-v3",
        authMode: "passcode",
        reset: true,
        token: resetToken,
        memberCode: resetPass,
        name: resetDisplay,
        emailHint: maskEmail_(resetEmail),
        expiresAt: new Date(resetExp).toISOString(),
        message: "Comment account reset & unlocked with your new token (" + resetPass + ")."
      });
    }

    if (action === "remove_account") {
      var delToken = String(data.token || "").trim();
      if (!delToken) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Please sign in first to remove your email account."
        });
      }

      var delAuthSheet = getAuthSheet_(ss);
      var delRow = findAuthRowByToken_(delAuthSheet, delToken);
      if (!delRow) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Sign in again to remove your account."
        });
      }
      var delExp = Number(delRow.values[5] || 0);
      var delEmail = normalizeEmail_(delRow.values[0]);
      if (!delExp || Date.now() > delExp || !delEmail) {
        return jsonOut_({
          ok: false,
          code: "UNAUTHORIZED",
          message: "Your member session expired. Sign in again to remove your account."
        });
      }

      // Remove from Subscribers sheet (bottom-up)
      if (subSheet.getLastRow() > 0) {
        var sRows = subSheet.getDataRange().getValues();
        var sEmailCol = 0;
        var sStart = 0;
        var sHdr = sRows[0].map(function (c) {
          return String(c || "").trim().toLowerCase();
        });
        var sDet = sHdr.indexOf("email");
        if (sDet !== -1) {
          sEmailCol = sDet;
          sStart = 1;
        } else if (sHdr[0] === "email") {
          sStart = 1;
        }
        for (var si = sRows.length - 1; si >= sStart; si--) {
          if (normalizeEmail_(sRows[si][sEmailCol]) === delEmail) {
            subSheet.deleteRow(si + 1);
          }
        }
      }

      // Remove from MemberAuth sheet (bottom-up)
      var aRows = delAuthSheet.getDataRange().getValues();
      for (var ai = aRows.length - 1; ai >= 1; ai--) {
        if (normalizeEmail_(aRows[ai][0]) === delEmail) {
          delAuthSheet.deleteRow(ai + 1);
        }
      }

      // Scrub email from Comments sheet while preserving discussion text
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
        message: "Your email address and comment unlock account have been removed."
      });
    }

    if (action === "sign_out") {
      var outToken = String(data.token || "").trim();
      if (outToken) {
        var sAuthSheet = getAuthSheet_(ss);
        var outRow = findAuthRowByToken_(sAuthSheet, outToken);
        if (outRow) {
          sAuthSheet.getRange(outRow.rowNumber, 5, 1, 2).setValues([["", 0]]);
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
    return raw as MemberSession;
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
    throw new Error('Member comments require a Google Apps Script Web App (/exec) URL.');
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
    body: JSON.stringify(payload),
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

export async function memberLoginWithPasscode(
  webhookUrl: string,
  email: string,
  passcode: string
): Promise<{
  ok: boolean;
  code?: string;
  createdPasscode?: boolean;
  token?: string;
  name?: string;
  emailHint?: string;
  expiresAt?: string;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'member_login',
    email,
    passcode,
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

export async function changeMemberPasscode(
  webhookUrl: string,
  token: string,
  newPasscode: string
): Promise<{
  ok: boolean;
  code?: string;
  memberCode?: string;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'change_passcode',
    token,
    newPasscode,
  });
}

export async function resetMemberAccount(
  webhookUrl: string,
  email: string,
  newPasscode: string
): Promise<{
  ok: boolean;
  code?: string;
  token?: string;
  memberCode?: string;
  name?: string;
  emailHint?: string;
  expiresAt?: string;
  message?: string;
}> {
  return postAppsScriptJson(webhookUrl, {
    action: 'reset_account',
    email,
    newPasscode,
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

