// Crew+ web clock-in (09-10-26, HR_SPEC 11b): a worker's Home in the browser, for iPhones. The SAME server as the
// Android app: the same login, row-level security decides what comes back, and the server's clock() function records
// the event and checks the sign's code. Nothing here is a rule the server does not also hold.
//
// Phone first, as the app (README "Phone-first clocking"): a tap writes a row to the queue (IndexedDB) and the screen
// redraws off it; the send is behind it. A row the server REFUSED (a rule) is kept with the reason; one that could not
// be sent waits for signal. A row belongs to the person who made it: it goes up under their login and no other, and
// only they see it (R.toSend, 15-10-26). With no signal the page opens from the service worker's copy and draws from
// the card (localStorage), the browser's twin of the app's offline card. 🚨 iPhone can throw stored data away after a
// week of disuse unless the page is added to the Home Screen: the install tip says so.
//
// `?demo=1` runs against an in-page pretend server (DemoApi) with no login and no network: the walk-through for a
// browser on the PC and for showing the screens to a business.

import { SUPABASE_URL, SUPABASE_KEY, ZONE, APP_NAME } from "./config.js";
import * as R from "./rules.js";

// ---------------------------------------------------------------- words (English; Albanian joins here)

const T = {
  signInTitle: "Sign in",
  signInLine: "Clock in and out from your phone.",
  email: "Email",
  password: "Password",
  signIn: "Sign in",
  oneMoment: "One moment",
  forgot: "I've forgotten my password",
  forgotTitle: "Forgotten password",
  forgotLine: "We'll email you a code.",
  emailCode: "Email me a code",
  sending: "Sending",
  backToSignIn: "Back to sign in",
  resetTitle: "New password",
  resetLine: "Type the code from the email and choose a new password.",
  codeFromEmail: "Code from the email",
  codeHint: "The number in the email",
  newPassword: "New password",
  newPasswordAgain: "New password again",
  atLeast: "At least 8 characters",
  mismatch: "The two passwords don't match.",
  // What stops "Set the new password" (R.resetProblem, 03-11-26): until then the button did nothing and said nothing.
  resetCode: "Type the whole code from the email.",
  resetShort: "The new password needs at least 8 characters.",
  setPassword: "Set the new password and sign in",
  sendAgain: "Send the code again",
  codeSent: "If that email has a login, a code is on its way to it. It works for an hour.",
  wrongLogin: "That email and password don't match. Check both, or use \"I've forgotten my password\".",
  notConfirmed: "Confirm your email first: open the link in the email you were sent, then sign in.",
  noSignal: "No connection. Check the signal and try again.",
  // The app's words for the server's errors (SignInScreen.plain), R.authProblem picks one (03-11-26). One sentence for a
  // wrong code and an old one: Supabase says the same for both.
  badCode: "That code is wrong or too old. Check it, or send a new one.",
  shortPassword: "The password is too short.",
  weakPassword: "Choose a stronger password: longer, and not one that's easy to guess.",
  tooMany: "Too many tries. Wait a minute, then try again.",
  noTeam: "This login isn't on a team yet. Ask your boss for an invite code and join from the Crew+ app on an Android phone.",
  reading: "Reading your company...",
  home: "HOME",
  hi: (name) => `Hi ${name}`,
  workedWeek: "Worked this week, finished shifts only",
  notClockedIn: "NOT CLOCKED IN",
  onShift: "ON SHIFT",
  onBreak: "ON A BREAK",
  workedSoFar: "Worked so far",
  started: "Started",
  breaks: "Breaks",
  noneYet: "None yet",
  underMinute: "Under a minute",
  clockIn: "Clock in",
  takeBreak: "Take break",
  endBreak: "End break",
  finish: "Finish shift",
  // The finish asks first, and can be taken back for ten minutes (03-11-26): the app's HomeScreen words.
  finishAsk: "Finish your shift?",
  finishAt: (time) => `You'll be clocked out at ${time}.`,
  finishYes: "Finish",
  notYet: "Not yet",
  finishedAt: (time) => `Finished at ${time}. Pressed it by mistake?`,
  carryOn: "Carry on working",
  sheetTitle: "Clock in",
  sheetLine: "Scan the QR code on the sign at work.",
  scan: "Scan the code",
  cantScan: "I can't scan it",
  cantScanNote: "Can't scan? You're still clocked in, and your manager sees it had no scan.",
  notASign: "That's not a Crew+ sign. Try the QR code on the sign at work.",
  cameraFailed: "The camera couldn't open. You can still clock in without scanning.",
  noCameraApi: "This browser can't use the camera here. You can still clock in without scanning.",
  cameraBlocked: "The browser is blocking the camera for this page. Allow it (tap the icon by the address, then Permissions, Camera), or take a photo of the sign instead. If the browser never asks, the phone has the camera switched off for it: Settings, Apps, the browser, Permissions, Camera.",
  cameraBusy: "The camera is in use by another app. Close that app and try again, or take a photo of the sign instead.",
  noCamera: "No camera was found. You can still clock in without scanning.",
  takePhoto: "Take a photo of the sign",
  photoReading: "Reading the photo",
  photoNotSign: "No Crew+ code in that photo. Get closer, fill the picture with the code, and try again.",
  codeReady: "The code from the sign is ready.",
  clockInHere: "Clock in at this sign",
  scanOn: "Camera on. Hold the sign inside the view.",
  scanCloser: "Move closer so the code fills the view, and hold still.",
  scanStuck: "Still nothing? Tap \"I can't scan it\": you're clocked in, and your manager sees it had no scan.",
  cancel: "Cancel",
  gettingLocation: "Getting your location",
  // Location is required to clock in and to finish (13-10-26): blocked in the browser, nothing is recorded.
  locationNeeded: (doing) => `To ${doing}, Crew+ checks once that your phone is at work, and this browser is blocking your location. Allow location for this page in the browser's settings (on an iPhone: Settings, Privacy & Security, Location Services, Safari Websites), then try again.` + (doing === "finish" ? " Until then you're still clocked in." : ""),
  finishChecked: (role) => role === "OWNER" ? null : role === "SUPERVISOR" ? "Finished. Your phone wasn't confirmed at work, so the owner will check it." : "Finished. Your phone wasn't confirmed at work, so your manager will check it.",
  clockedIn: "Clocked in.",
  savedOffline: "Saved on this phone. It goes up as soon as you have signal.",
  waiting: (n) => n === 1 ? "1 clock event is saved on this phone and goes up as soon as you have signal." : `${n} clock events are saved on this phone and go up as soon as you have signal.`,
  refused: "The server refused it.",
  ok: "OK",
  signedInAs: (email) => `Signed in as ${email}`,
  signOut: "Sign out",
  // Only this person's rows are counted: a row goes up under its maker's login and no other (R.toSend, 15-10-26).
  signOutAsk: (n) => n === 0 ? "Sign out? You'll need your email and password to sign in again."
    : (n === 1 ? "Sign out? 1 clock event you saved with no signal hasn't gone up yet. It stays on this phone and goes up only when you sign in here again"
      : `Sign out? ${n} clock events you saved with no signal haven't gone up yet. They stay on this phone and go up only when you sign in here again`)
      + ", never as anyone else. You'll need your email and password to do that.",
  // A row from before 15-10-26 whose maker cannot be known (R.claimLegacy): shown to whoever is signed in, sent by no one.
  unclaimed: (what) => `A clock event saved on this phone earlier didn't go up, and the phone can't tell whose it is, so it won't send it: ${what}. If it's yours, tell your manager, then tap OK.`,
  kinds: { IN: "Clock in", BREAK_START: "Break", BREAK_END: "End of break", OUT: "Finish" },
  installTitle: "Keep it like an app",
  installIos: "Tap Share, then \"Add to Home Screen\". It then opens from your Home Screen and keeps working with no signal.",
  demo: "Demo: a pretend company on this phone, nothing is sent anywhere.",
  ukTime: "Times are UK time.",
  privacy: "Your data and privacy",
  // Delete my account (27-10-26, HR_SPEC 12a): the same words as the Android app's dialog (ui/components/DeleteAccountDialog).
  deleteAccount: "Delete my account",
  deleteLogin: "Delete this login",
  deleteTitle: "Delete your account?",
  // Headings and a list since 28-10-26 (Albo's feedback), the same words as the app's dialog.
  deleteIntro: "You won't be able to sign in with this account again. This can't be undone.",
  deleteGoesTitle: "What will be deleted",
  deleteGoes: ["Your login", "The phone number, email and photo on your profile", "Your can't-work days, and any open shift you asked for that hasn't been decided"],
  deleteKeepsTitle: (company) => `What ${company} keeps`,
  deleteStays: (company) => `Your work records stay with your employer, ${company}, for as long as the law requires: your shifts, clock ins, holiday and sick requests, contracts, signatures and documents.`,
  deleteTold: "Your employer is told you deleted your account, and decides whether you stay on their team.",
  deleteGoesNoTeam: ["Your login"],
  deleteStaysNoTeam: "A team you worked for keeps its work records about you for as long as the law requires.",
  yourPassword: "Your password, to confirm",
  deleteConfirm: "Delete account",
  keepAccount: "Keep account",
  deleteWaiting: "A clock in saved on this phone hasn't reached the server yet. Try again when you have signal.",
  deleteFailed: "Your account wasn't deleted. Try again in a minute.",
  wrongPassword: "That password isn't right.",
  deleted: "Your account is deleted. Your employer keeps your work records for the time the law asks.",
  // The owner's two ways (Albo, 27-10-26): the same words as the app's OwnerDeleteDialog.
  ownerDeleteIntro: (company) => `You own ${company}, and its records hang on your account. There are two ways.`,
  ownerHandOver: "To keep the company going: in the Crew+ app, make someone else the owner (Team, their page, Role), then change your own role. You can then delete your account like anyone.",
  ownerClose: "To close the company: we send you a copy of its records, then delete the company, everything in it and its staff's logins within 30 days. Keep what the law asks you to keep first: pay records for six years, and any contracts or documents you need.",
  closeCompany: "Close the company",
};

// The staff privacy notice (15-10-26), the same words as the app's "Your data and privacy". A full address, so the link
// also works from the PC demo; it is outside the worker's scope, so an installed page opens it in a browser view.
const PRIVACY_URL = "https://reimel.xyz/privacy/crew.html";

// ---------------------------------------------------------------- the two doors to the server

const DEMO = new URLSearchParams(location.search).has("demo");
// The user id of the login a password reset's emailed code made, kept until that reset is done (SupabaseApi.leaveReset).
const RESET_KEY = "crew.reset";

class SupabaseApi {
  constructor() {
    this.dropOldServers();
    this.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    this.resetUid = null; // the login a reset's code check made (reset below); RESET_KEY remembers it past this page
    this.leaving = null;  // a sign-out still settling behind the screen (signOut below)
  }
  /**
   * A login kept from another server leaves this browser (12-12-26, the move from Ireland to London). The library names
   * its key after the project, so the old one is never read or cleared by it, and [stored] below takes the first "sb-"
   * key it meets: it would answer with the old server's person. Waiting clock ins live in IndexedDB and stay.
   */
  dropOldServers() {
    const ours = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-`;
    try { Object.keys(localStorage).filter((k) => k.startsWith("sb-") && !k.startsWith(ours)).forEach((k) => localStorage.removeItem(k)); } catch { /* storage may be blocked */ }
  }
  /** The login this browser holds, read from the library's own key: no network and nothing to wait for. Null for none. */
  stored() {
    try {
      const key = Object.keys(localStorage).find((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
      return key ? JSON.parse(localStorage.getItem(key)) : null;
    } catch { return null; }
  }
  /** Removes the stored login ourselves: the library clears it only when the server accepted the logout (the Android app's lesson, audit 09-10-26 H1). */
  forget() {
    try { Object.keys(localStorage).filter((k) => k.startsWith("sb-")).forEach((k) => localStorage.removeItem(k)); } catch { /* nothing to clear */ }
  }
  /**
   * The login, or null when there is none. 🚨 Throws when it could not be CHECKED (audit 27-11-26 W3): the hour-long
   * token had run out and nothing answered the renewal. The library hands that back as "no session" with an error, and
   * keeps the stored login; read as "no login", an hour with no signal signed the worker out and cleared their card.
   * Only the server refusing the renewal ends a login, and then the library has removed it, so the storage says which.
   */
  async session() {
    const { data, error } = await this.client.auth.getSession();
    if (data?.session) return data.session;
    if (error && this.stored()) throw error;
    return null;
  }
  async signIn(email, password) {
    await this.leaving; // the last person's sign-out settles first, or it could take this login with it
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  /**
   * 🚨 The login is gone from this phone FIRST, in the same turn as the tap, and the server is told behind it (audit
   * 27-11-26 W1). The library's own sign-out asks the server before it clears anything: with no signal the page sat on
   * the last person's Home for many seconds, and a tap in that time was queued as them.
   * The server is told by hand, with the token that was signed in, so the call can only ever end THAT login. The
   * library's sign-out still runs, behind the screen: it waits its turn after a token renewal still in flight, which
   * would otherwise write the login back when it lands, and sign-in waits for it (signIn above).
   */
  signOut() {
    this.resetUid = null;
    try { localStorage.removeItem(RESET_KEY); } catch { /* nothing to clear */ }
    const token = this.stored()?.access_token;
    this.forget();
    if (token) {
      fetch(`${SUPABASE_URL}/auth/v1/logout?scope=local`, { method: "POST", keepalive: true, headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY } })
        .catch(() => { /* no signal: the login is already gone from this phone, and its token runs out within the hour */ });
    }
    this.leaving = (async () => {
      try { await this.client.auth.signOut({ scope: "local" }); } catch { /* cleared below regardless */ }
      this.forget();
    })();
    return this.leaving;
  }
  async sendReset(email) { const { error } = await this.client.auth.resetPasswordForEmail(email); if (error) throw error; }
  /**
   * Delete this login (27-10-26; server 0031 and functions/crew-delete-account). The password is checked by signing in
   * again with it: the function accepts only a sign-in from the last ten minutes, so the password never travels to it.
   * Throws the function's own words (an owner, a failure part way) for the screen.
   */
  async deleteAccount(password) {
    const email = (await this.session())?.user?.email;
    if (!email) throw new Error(T.deleteFailed);
    await this.signIn(email, password);
    const token = (await this.session())?.access_token;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/crew-delete-account`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!res.ok) {
      let words = null;
      try { words = (await res.json()).error; } catch { /* not JSON: the general words below */ }
      throw new Error(words || T.deleteFailed);
    }
  }
  async reset(email, code, password) {
    // Checking the code spends it AND signs the person in, so a second try after a refused password uses that
    // sign-in, not the spent code (31-10-26, as the app). 🚨 Only the sign-in THIS reset's code made, remembered by
    // its user id (audit 01-11-26 W-h1): a login merely stored on the phone with the same email proves no code.
    await this.leaving; // as signIn: a sign-out still settling must not take the login the code is about to make
    const now = (await this.client.auth.getSession()).data.session?.user;
    const proven = !!this.resetUid && now?.id === this.resetUid && (now.email ?? "").toLowerCase() === email.trim().toLowerCase();
    if (!proven) {
      this.resetUid = null;
      const r = await this.client.auth.verifyOtp({ type: "recovery", email, token: code });
      if (r.error) throw r.error;
      this.resetUid = r.data?.user?.id ?? r.data?.session?.user?.id ?? null;
      // Remembered past this page too, until the reset is done: leaveReset below (audit 27-11-26 W4).
      try { if (this.resetUid) localStorage.setItem(RESET_KEY, this.resetUid); } catch { /* storage may be blocked */ }
    }
    const u = await this.client.auth.updateUser({ password });
    // Their current password typed as the new one: the code proved the email is theirs, so they are signed in with it.
    if (u.error && u.error.code !== "same_password") throw u.error;
    this.resetUid = null; // done: a later reset checks a code again
    try { localStorage.removeItem(RESET_KEY); } catch { /* nothing to clear */ }
  }
  /**
   * 🚨 A reset left half way signs out (audit 27-11-26 W4). Checking the emailed code signs the person in; when the new
   * password was then refused and they gave up, that login stayed stored, and the next open was their Home with no
   * password asked. Called when the reset screen is left and at every start (a page closed mid-reset): if the stored
   * login is still the one that reset's code made, it ends here. Any other login is left alone.
   */
  leaveReset() {
    let uid = this.resetUid;
    try { uid = uid ?? localStorage.getItem(RESET_KEY); } catch { /* storage may be blocked */ }
    if (!uid) return;
    if (this.stored()?.user?.id === uid) { this.signOut(); return; }
    this.resetUid = null;
    try { localStorage.removeItem(RESET_KEY); } catch { /* nothing to clear */ }
  }
  async me(uid) {
    const { data, error } = await this.client.from("people").select("id, name, role, company_id").eq("user_id", uid);
    if (error) throw error;
    return (data ?? []).find((p) => p) ?? null;
  }
  async company() { const { data, error } = await this.client.from("companies").select("*").limit(1); if (error) throw error; return data?.[0] ?? null; }
  async sites() { const { data, error } = await this.client.from("sites").select("id, name, latitude, longitude, radius_metres"); if (error) throw error; return (data ?? []).map((s) => ({ id: s.id, name: s.name, latitude: s.latitude, longitude: s.longitude, radiusMetres: s.radius_metres })); }
  async events(personId, sinceIso) {
    const { data, error } = await this.client.from("clock_events").select("id, kind, at, site_check, location, recorded_offline").eq("person_id", personId).gte("at", sinceIso).order("at").limit(1000);
    if (error) throw error;
    return (data ?? []).map(rowToEvent);
  }
  /**
   * The time corrections made since [sinceIso] (audit 27-11-26 B9), the same read as the app's (SupabaseCrewData:
   * clock_fixes by the moment each was made). Row-level security hands a worker only the fixes on their OWN events
   * (clock_fixes_read, server 0009: can_see of the event's person), so nothing here is anyone else's.
   */
  async fixes(sinceIso) {
    const { data, error } = await this.client.from("clock_fixes").select("id, event_id, new_time, at").gte("at", sinceIso).order("id").limit(1000);
    if (error) throw error;
    return (data ?? []).map((f) => ({ id: f.id, eventId: f.event_id, newTimeMillis: Date.parse(f.new_time), atMillis: Date.parse(f.at) }));
  }
  /**
   * 🚨 Sent with the token the flush checked for THIS row, never the library's stored login (audit 01-11-26 W1): the
   * library reads the login from storage on every request, so a sign-out, or a sign-in in another tab, while one row
   * was still going sent the rest as the next person, or with no login at all ("permission denied", filed as a
   * refusal for good). Posted by hand like deleteAccount; the server's errors keep their code and words.
   */
  async clock(params, token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/clock`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    let data = null;
    try { data = await res.json(); } catch { /* an empty or non-JSON answer (a gateway page): decided below */ }
    // The status travels with the code: a refusal needs both, as the app's Net.isRefusal (audit 27-11-26 B10).
    if (!res.ok) throw { status: res.status, code: data?.code, message: data?.message ?? `The server answered ${res.status}.` };
    return rowToEvent(Array.isArray(data) ? data[0] : data);
  }
  /** "Carry on working" (03-11-26): undo_finish (0012) removes the finish and leaves the trail on the clock in. */
  async undoFinish(eventId) {
    const { error } = await this.client.rpc("undo_finish", { p_out_event: eventId });
    if (error) throw error;
  }
}

/**
 * The pretend server for the demo: one site, events kept in memory, no network at all. Any email signs in as a pretend
 * worker of its own (alex@example.com, the default, is Alex Morgan), so a shared phone can be walked with two sign-ins.
 * As the real clock(), an event is recorded as the SIGNED-IN person's, whoever made the row on the phone: that is what
 * let one worker's queued clock in go up as another's before 15-10-26, and what the walk shows no longer happens.
 */
class DemoApi {
  constructor() {
    this.user = null;
    this.rows = [];
    this.site = { id: "site", name: "Main site", latitude: 51.063, longitude: -0.3258, radiusMetres: 150 };
  }
  async wait() { await new Promise((r) => setTimeout(r, 350)); if (!navigator.onLine) throw new TypeError("Failed to fetch"); }
  login(email) { const e = (email || "alex@example.com").trim().toLowerCase(); this.user = { user: { id: `demo-user-${e}`, email: e } }; }
  person() {
    const local = (this.user?.user?.email ?? "alex@example.com").split("@")[0];
    const name = local === "alex" ? "Alex Morgan" : local.split(/[^a-z]+/i).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ") || "Sam";
    // owner@example.com is the pretend owner (27-10-26), so the owner's Delete my account page can be walked too.
    return { id: `demo-${local}`, name, role: local === "owner" ? "OWNER" : "WORKER", company_id: "demo-co" };
  }
  async session() { return this.user; }
  async signIn(email) { await this.wait(); this.login(email); }
  async signOut() { this.user = null; }
  async deleteAccount() { await this.wait(); }
  async sendReset() { await this.wait(); }
  async reset() { await this.wait(); this.login("alex@example.com"); }
  leaveReset() { /* the demo's reset signs in only when it is done */ }
  async me() { await this.wait(); return this.person(); }
  async company() { return { id: "demo-co", name: "Waves Car Wash (demo)", plan: "clock", time_zone: "Europe/London" }; }
  async sites() { return [this.site]; }
  async events(personId) { return this.rows.filter((r) => r.personId === personId).map(({ personId: _, ...e }) => e); }
  async fixes() { return []; } // nobody corrects a time in the demo
  async clock(p) {
    await this.wait();
    const personId = this.person().id;
    const st = R.state(this.rows.filter((r) => r.personId === personId), Date.now());
    // As the real server answers one of its own raises: 400 with P0001 (a refusal needs both, R.isRefusal).
    if (p.p_kind === "BREAK_START" && st !== "WORKING") throw { status: 400, code: "P0001", message: "You're not clocked in." };
    if (p.p_kind === "BREAK_END" && st !== "ON_BREAK") throw { status: 400, code: "P0001", message: "You're not on a break." };
    if (p.p_kind === "OUT" && st === "NOT_WORKING") throw { status: 400, code: "P0001", message: "You're not clocked in." };
    const code = (p.p_code ?? "").toUpperCase();
    // The Android app's own demo site code (data/local/DemoSeed), so the app's printed demo sign works in this demo too.
    // A finish keeps its evidence as the server's clock() does since 0028: the sign, else the button.
    const located = p.p_kind === "IN" || (p.p_kind === "OUT" && ["TAG", "QR", "BUTTON"].includes(p.p_method));
    const proved = !located ? "NONE"
      : code === "DEMP234567" && p.p_method !== "BUTTON" ? (p.p_method ?? "QR")
      : p.p_kind === "OUT" ? "BUTTON" : "NONE";
    const ev = { id: p.p_client_id, kind: p.p_kind, atMillis: p.p_offline ? Date.parse(p.p_device_time) : Date.now(), siteCheck: proved, location: located ? (p.p_location ?? "UNAVAILABLE") : "UNAVAILABLE", recordedOffline: !!p.p_offline };
    this.rows.push({ ...ev, personId });
    return ev;
  }
  /** As undo_finish (0012) for the worker's own finish: their last event, under ten minutes old. */
  async undoFinish(eventId) {
    await this.wait();
    const personId = this.person().id;
    const mine = this.rows.filter((r) => r.personId === personId).sort((a, b) => a.atMillis - b.atMillis);
    const last = mine[mine.length - 1];
    if (!last || last.id !== eventId || last.kind !== "OUT") throw { code: "P0001", message: "That finish no longer exists." };
    if (Date.now() - last.atMillis > R.UNDO_FINISH_MS) throw { code: "P0001", message: "It's too late to undo that finish here. Ask for the times to be put right." };
    this.rows = this.rows.filter((r) => r !== last);
  }
}

function rowToEvent(r) {
  return { id: r.id, kind: r.kind, atMillis: Date.parse(r.at), siteCheck: r.site_check, location: r.location, recordedOffline: !!r.recorded_offline };
}

const api = DEMO ? new DemoApi() : new SupabaseApi();

// ---------------------------------------------------------------- the queue (IndexedDB) and the card (localStorage)

const Q = {
  db: null,
  async open() {
    if (this.db) return this.db;
    this.db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(DEMO ? "crew-web-demo" : "crew-web", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("queue", { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("queue", mode);
      const req = fn(tx.objectStore("queue"));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
    });
  },
  all() { return this.run("readonly", (s) => s.getAll()).then((rows) => (rows ?? []).sort((a, b) => a.atMillis - b.atMillis)); },
  add(row) { return this.run("readwrite", (s) => s.put(row)); },
  update(row) { return this.run("readwrite", (s) => s.put(row)); },
  remove(id) { return this.run("readwrite", (s) => s.delete(id)); },
};

const CARD_KEY = DEMO ? "crew.card.demo" : "crew.card";
const card = {
  read() { try { return JSON.parse(localStorage.getItem(CARD_KEY) || "null"); } catch { return null; } },
  write(c) { try { localStorage.setItem(CARD_KEY, JSON.stringify(c)); } catch { /* storage may be blocked */ } },
  clear() { try { localStorage.removeItem(CARD_KEY); } catch { /* nothing to clear */ } },
};

// ---------------------------------------------------------------- state

let screen = "loading"; // loading | signin | forgot | reset | noteam | home | delete
let deleteFrom = "home"; // where Keep account goes back to: home, or noteam for a login on no team
let busy = false;
let msg = null;          // { tone, text } on the sign-in screens
let note = null;         // a short line on Home after a tap
let view = null;         // { me, company, sites, events, fixes, email, uid }
let queue = [];
let sheet = false;
let sheetAt = 0;         // when a sheet opened: the second tap of a double tap lands on its backdrop and must not close it
let finishAsk = false;   // "Finish your shift?" is up (03-11-26)
let tapping = false;     // a clock tap is being saved: the clock buttons wait, so a double tap is one tap (03-11-26)
let photoOffer = false;  // the live camera was refused on this device: the sheet also offers a photo of the sign
let scanning = null;     // { stream, wrap, timer, started }
let flushing = false;
let resetEmail = "";
let pollTimer = null;
let lastHtml = "";       // render() swaps the DOM only when the picture changed: a swap under a thumb loses the tap
// "Carry on working" needs the server's id for a finish that went up (the queue row's id is the phone's): row id to it.
const landed = new Map();
// Finishes taken back: kept out of a read that started before the undo landed, or the finish would reappear.
const undone = new Set();

// A code handed in the address: an old sign's link (https://reimel.xyz/clock/<code>) opened by the phone's own camera
// app or any QR reader, sent here by the site's 404 page as ?code=. Offered as "Clock in at this sign" once signed in,
// kept through the sign-in in sessionStorage, and forgotten the moment it is used, declined or no longer applies.
let pendingCode = (() => {
  const q = new URLSearchParams(location.search);
  let code = R.parseSiteCode(q.get("code") ?? "");
  // 🚨 Whatever a login link could carry (a ?code= that is not a sign's, a token, an #access_token) leaves the address
  // and the history at once, never read: nothing here signs in from a link (audit 01-11-26 W-h3).
  const AUTH_KEYS = ["code", "token", "token_hash", "type", "error", "error_code", "error_description"];
  const authHash = /(^#|&)(access_token|refresh_token|provider_token|token_hash|error_description)=/.test(location.hash);
  if (AUTH_KEYS.some((k) => q.has(k)) || authHash) {
    AUTH_KEYS.forEach((k) => q.delete(k));
    history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q.toString() : "") + (authHash ? "" : location.hash));
  }
  if (code) {
    try { sessionStorage.setItem("crew.code", code); } catch { /* fine without */ }
  } else {
    try { code = R.parseSiteCode(sessionStorage.getItem("crew.code") ?? ""); } catch { code = null; }
  }
  return code;
})();
function dropCode() { pendingCode = null; try { sessionStorage.removeItem("crew.code"); } catch { /* nothing to clear */ } }

const app = document.getElementById("app");
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 0x3) | 0x8).toString(16); }));
// The company's own time zone (server 0055, 26-11-26), London until the company row says otherwise. The day and the
// clock times below are drawn in it; a name the browser doesn't know keeps the last good one.
let zone = ZONE;
let fmtDay = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short" });
let fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false });
function useZone(z) {
  const next = z || ZONE;
  if (next === zone) return;
  try {
    fmtDay = new Intl.DateTimeFormat("en-GB", { timeZone: next, weekday: "short", day: "numeric", month: "short" });
    fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: next, hour: "2-digit", minute: "2-digit", hour12: false });
    zone = next;
  } catch { /* an unknown zone: keep the last good one */ }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;
const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

/**
 * The events the screen reasons from: the server's, each at the time a manager corrected it to (R.effective, audit
 * 27-11-26 B9; a card from before that has no fixes), plus this person's rows still waiting here (phone first).
 */
function effectiveEvents() {
  const pending = R.toSend(queue, view?.me?.id).map((r) => ({ id: r.id, kind: r.kind, atMillis: r.atMillis, siteCheck: r.method ?? "NONE", location: r.location ?? "UNAVAILABLE", recordedOffline: true }));
  const ids = new Set(pending.map((p) => p.id));
  return [...R.effective(view?.events ?? [], view?.fixes ?? []).filter((e) => !ids.has(e.id)), ...pending];
}

// ---------------------------------------------------------------- start up

async function start() {
  if ("serviceWorker" in navigator && !DEMO) navigator.serviceWorker.register("sw.js").catch(() => { /* the page still works without it */ });
  queue = await Q.all().catch(() => []);
  // 🚨 Rows from before 15-10-26 carry no person: each goes to the person on the card the last page wrote, else to no
  // one (R.claimLegacy). Decided HERE, before a dead login clears the card below, and written back once.
  const legacy = R.claimLegacy(queue, card.read()?.me?.id ?? null);
  if (legacy.length) {
    await Promise.all(legacy.map((r) => Q.update(r))).catch(() => { /* tried again on the next open */ });
    queue = await Q.all().catch(() => queue);
  }
  // Attached before any screen is chosen: a sign-in later in the page's life must still flush on signal.
  window.addEventListener("online", () => flush());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && screen === "home") { refresh(); flush(); } });
  // A password reset given up half way, on this page or one closed since, ends its login here (audit 27-11-26 W4).
  api.leaveReset();
  // 🚨 "Could not be checked" is not "no login" (audit 27-11-26 W3): with no signal and the hour-long token run out, the
  // login is still stored, so the card stays and Home is drawn from it. The read below keeps what it has.
  let session = null, unchecked = false;
  try { session = await api.session(); } catch { unchecked = true; }
  if (!session && !unchecked) {
    // No login. A card from before means the login ENDED (the library clears a dead one); the card goes with it.
    card.clear();
    screen = "signin";
    render();
    return;
  }
  const cached = card.read();
  if (cached && cached.me) {
    view = cached;
    useZone(cached.company?.time_zone);
    screen = "home";
    render();
  } else {
    screen = "loading";
    render();
  }
  await refresh(session);
  startPolling();
}

/**
 * Reads who I am and my recent events; keeps what it has when the server cannot be reached.
 * 🚨 A read belongs to the login it started under (audit 27-11-26 W2): every sign-out bumps flushGen, and a read that
 * comes back after one shows nothing and stores nothing. Without the check a read already in flight landed after the
 * sign-out and put the last person's Home and card back.
 */
async function refresh(session) {
  const gen = flushGen;
  try {
    const s = session ?? (await api.session());
    if (gen !== flushGen) return;
    if (!s) { await signedOut(); return; }
    const me = await api.me(s.user.id);
    if (gen !== flushGen) return;
    if (!me) { screen = "noteam"; view = { email: s.user.email }; card.clear(); render(); return; }
    const [company, sites] = await Promise.all([api.company(), api.sites()]);
    const since = new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString();
    // The corrections a manager made come with the events, so Home shows the times the app shows (audit 27-11-26 B9).
    const [read, fixes] = await Promise.all([api.events(me.id, since), api.fixes(since)]);
    if (gen !== flushGen) return;
    const events = read.filter((e) => !undone.has(e.id));
    // uid: the login this person was read under, which a flush checks against the login it is about to send with.
    useZone(company?.time_zone);
    view = { me, company, sites, events, fixes, email: s.user.email, uid: s.user.id };
    card.write(view);
    screen = "home";
    render();
    flush();
  } catch (e) {
    if (gen !== flushGen) return; // signed out while it was going: the sign-in screen is not this read's to change
    // No signal, or a server trouble: the card (if any) stays on screen. A login the server no longer knows comes
    // back as a session of null on the next getSession, which the start-up handles.
    if (!view) { screen = "signin"; msg = { tone: "warn", text: T.noSignal }; }
    render();
  }
}

function startPolling() {
  clearInterval(pollTimer);
  pollTimer = setInterval(() => { if (document.visibilityState === "visible" && screen === "home") refresh(); }, 20000);
}

/**
 * The queue stays: this person's rows wait here for them to sign in again, and no one else's login sends them.
 * 🚨 Everything of this person leaves the phone and the screen in ONE turn, with nothing waited for (audit 27-11-26 W1):
 * the stored login goes first (api.signOut clears it before it tells the server), then the card and Home. The server's
 * answer is not waited for, here or by the callers.
 */
async function signedOut() {
  flushGen++; // a flush still going stops at its next row, and a read still going shows nothing (audit 01-11-26 W1, 27-11-26 W2)
  clearInterval(pollTimer);
  api.signOut();
  // A sign's code handed in the address was this person's to use: the next one to sign in is not offered it (W-h2).
  dropCode();
  card.clear();
  view = null;
  useZone(null);
  screen = "signin";
  msg = null;
  // The last tap's line ("Saved on this phone...") is about this person: the next one to sign in must not see it.
  note = null;
  sheet = false;
  finishAsk = false;
  render();
}

// ---------------------------------------------------------------- the queue going up

// Bumped by every sign-out, so a flush that is still going can tell (audit 01-11-26 W1), and a read too (refresh, W2).
let flushGen = 0;

async function flush() {
  if (flushing || DEMO && !navigator.onLine) return;
  flushing = true;
  const gen = flushGen;
  try {
    // 🚨 Only the signed-in person's rows, under their own login and no other (R.toSend): before 15-10-26 every row
    // went up under whoever was signed in, so A's clock in saved with no signal became B's once B signed in on the
    // same phone. The login is read again here, not trusted from the card: another tab of this browser can sign
    // someone else in, and the server records an event as the LOGIN's person, whoever's row it was.
    // 🚨 Read again before EVERY row, and the row sent with that very token (audit 01-11-26 W1): read once before the
    // loop, a sign-out or a sign-in while one row was still going sent the rest as the next person, or as no one.
    const me = view?.me?.id, uid = view?.uid;
    if (!me || !uid) return;
    const rows = R.toSend(await Q.all(), me);
    let offline = false;
    for (const r of rows) {
      const s = await api.session().catch(() => null);
      if (gen !== flushGen || !s || s.user?.id !== uid) break; // signed out, or someone else in: the rest wait for their maker
      offline = R.asOffline(Date.now() - r.atMillis, offline);
      const params = {
        p_kind: r.kind,
        p_code: r.code ?? null,
        p_method: r.method ?? null,
        p_location: r.location ?? "UNAVAILABLE",
        p_device_time: new Date(r.atMillis).toISOString(),
        p_offline: offline,
        p_client_id: r.id,
      };
      if (offline) params.p_device_now = new Date().toISOString();
      try {
        const ev = await api.clock(params, s.access_token);
        if (ev?.id) landed.set(r.id, ev.id);
        // It went up as its maker. Shown only if the screen is still theirs: a sign-out may have come while it went.
        if (gen === flushGen && view?.me?.id === me && ev && !view.events.some((e) => e.id === ev.id)) { view.events.push(ev); card.write(view); }
        await Q.remove(r.id);
      } catch (e) {
        if (gen !== flushGen) break; // signed out while it was going: kept for its maker, never filed as refused
        if (R.isRefusal(e)) { r.refused = e.message || T.refused; await Q.update(r); continue; }
        break; // keep it, and the rest behind it: order must hold
      }
    }
  } finally {
    flushing = false;
    queue = await Q.all().catch(() => queue);
    render();
  }
}

/** A double tap lands its second tap within this; the clock buttons stay off at least this long after a tap. */
const TAP_HOLD_MS = 800;

async function tap(kind, extra = {}) {
  // The row is the signed-in person's from the moment it exists, and only their flush sends it (R.toSend).
  const personId = view?.me?.id;
  if (!personId) return; // Home is drawn only for a known person, so a tap without one has nowhere to belong
  // 🚨 One clock tap at a time (03-11-26): a double tap on Take break queued two break starts, the server refused the
  // second, and the worker read "You're not clocked in." under ON A BREAK. A second tap landing on the NEW button
  // (End break, in the same place) would have ended the break. The buttons are drawn off while this runs.
  if (tapping) return;
  tapping = true;
  const started = Date.now();
  try {
    const row = { id: uuid(), kind, atMillis: Date.now(), queuedAt: Date.now(), ...extra, personId };
    await Q.add(row);
    queue = await Q.all();
    render();
    const sending = flush();
    // Waited for BRIEFLY, only to choose an honest sentence; the screen already shows the tap.
    await Promise.race([sending, new Promise((r) => setTimeout(r, 3000))]);
    const still = queue.find((q) => q.id === row.id);
    note = still ? (still.refused ? still.refused : T.savedOffline) : (kind === "IN" ? T.clockedIn : null);
  } finally {
    await new Promise((r) => setTimeout(r, Math.max(0, TAP_HOLD_MS - (Date.now() - started))));
    tapping = false;
    render();
  }
}

// ---------------------------------------------------------------- clock in and finish: sign, location, queue

/**
 * One position, or null when there is none to be had (no fix, a timeout), or { denied: true } when the browser refuses
 * this page location. 🚨 Location is REQUIRED to clock in and to finish (13-10-26, Albo: "otherwise they can do it from
 * home"): a refusal stops there, and only a reading that fails is recorded and flagged. A browser cannot tell a faked
 * position from a real one; the Android app can, and records it as FAKED.
 */
function position() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }),
      (e) => resolve(e?.code === 1 ? { denied: true } : null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
    );
  });
}

/** Reads the position for a clock in or finish: the site check's answer, or null when the browser refused it. */
async function locate() {
  busy = true;
  note = T.gettingLocation;
  render();
  const pos = await position();
  busy = false;
  note = null;
  if (pos?.denied) return null;
  return pos && view?.sites?.length ? R.siteCheck(view.sites, pos.lat, pos.lon, pos.acc) : "UNAVAILABLE";
}

async function clockInWith(code, method) {
  dropCode();
  sheet = false;
  const location = await locate();
  if (location === null) { note = T.locationNeeded("clock in"); render(); return; }
  await tap("IN", { code, method, location });
}

/**
 * The finish (13-10-26): the location is read as for a clock in, and BUTTON tells the server this finish asked for one,
 * so a manager's phone judges it (an older page sent nothing, which the server still stores as "never asked"). The time
 * is the TAP, not the end of the up-to-eight-second read.
 */
async function finishWith() {
  const at = Date.now();
  const location = await locate();
  if (location === null) { note = T.locationNeeded("finish"); render(); return; }
  await tap("OUT", { method: "BUTTON", location, atMillis: at });
  if (!note && location !== "INSIDE") { note = T.finishChecked(view?.me?.role); render(); }
}

/**
 * "Carry on working" (03-11-26, the app's undo; rules in R.undoableFinish and server 0012): a finish pressed by mistake,
 * taken back within ten minutes. Still WAITING on this phone, the row is simply removed and the server never hears of
 * it; already on the server, undo_finish removes it and leaves the trail on the clock in. 🚨 Decided with the queue held
 * (flushing), as the app decides under its flush lock: a send may be carrying that very row up, and a row removed here
 * just after it landed would leave a finish on the server that this phone believes it took back.
 */
async function undoFinish(id) {
  if (busy || tapping || !id || !view?.me) return;
  busy = true; note = null; render();
  while (flushing) await new Promise((r) => setTimeout(r, 100));
  flushing = true;
  let words = null;
  try {
    const waiting = R.toSend(await Q.all(), view.me.id).some((r) => r.id === id);
    if (waiting) {
      await Q.remove(id);
    } else {
      const serverId = landed.get(id) ?? id;
      await api.undoFinish(serverId);
      undone.add(serverId);
      view.events = view.events.filter((e) => e.id !== serverId);
      card.write(view);
    }
  } catch (e) {
    words = /Failed to fetch|NetworkError|Load failed|network/i.test(String(e?.message ?? "")) ? T.noSignal : String(e?.message ?? "").slice(0, 160) || T.noSignal;
  } finally {
    flushing = false;
    busy = false;
    queue = await Q.all().catch(() => queue);
    note = words;
    render();
  }
}

async function openScanner() {
  const video = document.createElement("video");
  video.setAttribute("playsinline", ""); video.setAttribute("autoplay", ""); video.muted = true;
  const wrap = document.createElement("div");
  wrap.className = "scan";
  wrap.appendChild(video);
  const bar = document.createElement("div");
  bar.className = "bar";
  bar.innerHTML = `<p class="small muted" id="scanmsg">${esc(T.sheetLine)}</p><div class="row"><button class="btn outline" data-act="scan-cancel">${esc(T.cancel)}</button><button class="btn tonal" data-act="cant-scan">${esc(T.cantScan)}</button></div>`;
  wrap.appendChild(bar);
  document.body.appendChild(wrap);
  const say = (text) => { const m = document.getElementById("scanmsg"); if (m) m.textContent = text; };
  // Registered BEFORE the permission prompt, so Cancel during the prompt closes the view and the late stream is dropped.
  const mine = { stream: null, wrap, timer: 0, started: Date.now() };
  scanning = mine;
  if (!navigator.mediaDevices?.getUserMedia) { closeScanner(); sheet = true; note = T.noCameraApi; render(); return; }
  let stream;
  try {
    // A wide, sharp frame: the sign's 21-module code needs about 5 px a module once a lens is soft (jsQR measured
    // 09-10-26, web/test/qr_decode_limits.mjs), so about 150 px wide, and the browser's default frame is only 640 wide.
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    // Say why, and from now on offer the phone's own camera app (a photo) as the way past a browser that blocks the
    // live camera: Samsung Internet on Albo's phone did (09-10-26) while a plain Chromium browser on it did not.
    const name = e?.name ?? "";
    if (scanning === mine) {
      closeScanner();
      sheet = true;
      photoOffer = true;
      note = name === "NotAllowedError" || name === "SecurityError" ? T.cameraBlocked
        : name === "NotReadableError" || name === "AbortError" ? T.cameraBusy
        : name === "NotFoundError" ? T.noCamera
        : T.cameraFailed;
      render();
    }
    return;
  }
  if (scanning !== mine) { stream.getTracks().forEach((t) => t.stop()); return; }
  mine.stream = stream;
  video.srcObject = stream;
  await video.play().catch(() => { /* iOS needs the gesture; the user's tap was one */ });
  say(T.scanOn);
  // The reader: the browser's own first (Chrome on Android reads soft and tilted codes through the system's barcode
  // module), jsQR on a copied frame otherwise (Safari has no reader of its own).
  let detector = null;
  try {
    if ("BarcodeDetector" in window && (await window.BarcodeDetector.getSupportedFormats()).includes("qr_code")) {
      detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    }
  } catch { detector = null; }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const found = (text) => {
    const code = R.parseSiteCode(text);
    if (code) { closeScanner(); clockInWith(code, "QR"); return true; }
    say(T.notASign);
    return false;
  };
  const readFrame = async () => {
    if (video.readyState < 2 || !video.videoWidth) return false;
    if (detector) {
      try {
        const codes = await detector.detect(video);
        return codes.some((c) => c.rawValue && found(c.rawValue));
      } catch {
        detector = null; // the browser's reader is not usable on this device (no module installed): jsQR from here
        return false;
      }
    }
    if (!window.jsQR) return false;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hit = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
    return !!(hit && hit.data && found(hit.data));
  };
  const loop = async () => {
    if (scanning !== mine) return;
    // 🚨 One bad frame (the first often has no size yet) must never end the scan: the old loop threw and went quiet.
    try { if (await readFrame()) return; } catch { /* next frame */ }
    if (scanning !== mine) return;
    const age = Date.now() - mine.started;
    if (age > 15000) say(T.scanStuck); else if (age > 6000) say(T.scanCloser);
    mine.timer = setTimeout(loop, 120);
  };
  loop();
}

function closeScanner() {
  if (!scanning) return;
  clearTimeout(scanning.timer);
  if (scanning.stream) scanning.stream.getTracks().forEach((t) => t.stop());
  scanning.wrap.remove();
  scanning = null;
}

/** A photo of the sign from the phone's own camera app (the file input with capture): decoded here, never kept or sent. */
async function readPhoto(file) {
  if (!file) return;
  sheet = false;
  busy = true;
  note = T.photoReading;
  render();
  let text = null;
  try {
    let bitmap;
    try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch { bitmap = await createImageBitmap(file); }
    // Enough pixels for the code, not the whole 12-megapixel photo: the decoder reads a 150 px code comfortably.
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    if ("BarcodeDetector" in window) {
      try {
        const d = new window.BarcodeDetector({ formats: ["qr_code"] });
        const codes = await d.detect(canvas);
        text = codes.find((c) => c.rawValue)?.rawValue ?? null;
      } catch { text = null; }
    }
    if (!text && window.jsQR) {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      text = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
    }
  } catch { text = null; }
  busy = false;
  note = null;
  const code = text ? R.parseSiteCode(text) : null;
  if (code) { await clockInWith(code, "QR"); return; }
  sheet = true;
  note = text ? T.notASign : T.photoNotSign;
  render();
}

// ---------------------------------------------------------------- actions

async function act(name, el) {
  const val = (id) => document.getElementById(id)?.value?.trim() ?? "";
  switch (name) {
    case "signin": {
      const email = val("email"), password = document.getElementById("password")?.value ?? "";
      if (!email || !password) return;
      busy = true; msg = null; render();
      try { await api.signIn(email, password); busy = false; screen = "loading"; render(); await refresh(); startPolling(); }
      catch (e) { busy = false; msg = { tone: "bad", text: plain(e) }; render(); }
      return;
    }
    // Leaving the reset screen ends the login its code made, if the reset was not finished (audit 27-11-26 W4).
    case "to-forgot": api.leaveReset(); screen = "forgot"; msg = null; render(); return;
    case "to-signin": api.leaveReset(); screen = "signin"; msg = null; render(); return;
    case "send-code": {
      const email = val("email");
      if (!email) return;
      busy = true; msg = null; render();
      try { await api.sendReset(email); resetEmail = email; busy = false; screen = "reset"; msg = { tone: "info", text: T.codeSent }; render(); }
      catch (e) { busy = false; msg = { tone: "bad", text: plain(e) }; render(); }
      return;
    }
    case "reset": {
      // 6 to 10 digits: the length is Supabase's "Email OTP Length" setting (31-10-26 it sent 8 and the app cut them to 6).
      const code = val("code").replace(/\D/g, ""), p1 = document.getElementById("p1")?.value ?? "", p2 = document.getElementById("p2")?.value ?? "";
      const problem = R.resetProblem(code, p1, p2);
      if (problem) { msg = { tone: "bad", text: { code: T.resetCode, short: T.resetShort, mismatch: T.mismatch }[problem] }; render(); return; }
      busy = true; msg = null; render();
      try { await api.reset(resetEmail, code, p1); busy = false; screen = "loading"; render(); await refresh(); startPolling(); }
      catch (e) { busy = false; msg = { tone: "bad", text: plain(e) }; render(); }
      return;
    }
    case "clock-in": if (!busy && !tapping) { sheet = true; sheetAt = Date.now(); note = null; render(); } return;
    case "sheet-close": sheet = false; dropCode(); render(); return;
    case "clock-in-code": { const c = pendingCode; dropCode(); if (c) await clockInWith(c, "QR"); return; }
    case "scan": sheet = false; render(); await openScanner(); return;
    case "scan-cancel": closeScanner(); return;
    case "cant-scan": closeScanner(); await clockInWith(null, "NONE"); return;
    case "break": await tap("BREAK_START"); return;
    case "break-end": await tap("BREAK_END"); return;
    // The finish asks first, as the app's Home does (03-11-26): one tap no longer ends a shift.
    case "finish": if (!busy && !tapping) { finishAsk = true; sheetAt = Date.now(); note = null; render(); } return;
    case "finish-no": finishAsk = false; render(); return;
    case "finish-yes": finishAsk = false; if (!busy && !tapping) await finishWith(); else render(); return;
    case "undo-finish": await undoFinish(el.dataset.id); return;
    case "dismiss": {
      // Only a row this person is shown: their own refused one, or an unclaimed one (R.unclaimed).
      const row = queue.find((q) => q.id === el.dataset.id);
      if (row && (row.unclaimed || row.personId === view?.me?.id)) await Q.remove(row.id);
      queue = await Q.all(); render(); return;
    }
    case "note-ok": note = null; render(); return;
    case "signout": if (confirm(T.signOutAsk(R.toSend(queue, view?.me?.id).length))) await signedOut(); return;
    case "to-delete": deleteFrom = screen; screen = "delete"; msg = null; render(); return;
    case "keep-account": if (!busy) { screen = deleteFrom; msg = null; render(); } return;
    case "delete": {
      const password = document.getElementById("delpw")?.value ?? "";
      if (!password || busy) return;
      const meId = view?.me?.id;
      // A clock in saved with no signal is the employer's record, and after the delete no login could send it.
      if (meId) {
        await flush();
        queue = await Q.all();
        if (R.toSend(queue, meId).length) { msg = { tone: "warn", text: T.deleteWaiting }; render(); return; }
      }
      busy = true; msg = null; render();
      try {
        await api.deleteAccount(password);
        // Their refused rows, kept for them to read, have nobody to read them now.
        for (const r of meId ? R.rowsOf(queue, meId) : []) await Q.remove(r.id);
        queue = await Q.all();
        busy = false;
        await signedOut();
        msg = { tone: "info", text: T.deleted };
        render();
      } catch (e) {
        busy = false;
        msg = { tone: "bad", text: /Invalid login credentials/i.test(String(e?.message ?? "")) ? T.wrongPassword : plain(e) };
        render();
      }
      return;
    }
    default: return;
  }
}

function plain(e) {
  const key = R.authProblem(e);
  if (key) return T[key];
  return String(e?.message ?? e ?? "").slice(0, 160) || T.noSignal;
}

// ---------------------------------------------------------------- drawing

function render() {
  // A code from the address opens the sheet by itself, once signed in and not clocked in; otherwise it no longer applies.
  if (pendingCode && screen === "home" && !busy && !sheet) {
    if (R.state(effectiveEvents(), Date.now()) === "NOT_WORKING") { sheet = true; sheetAt = Date.now(); } else dropCode();
  }
  // "Finish your shift?" only while there is a shift to finish (a finish from another phone may have landed meanwhile).
  if (finishAsk && (screen !== "home" || R.state(effectiveEvents(), Date.now()) === "NOT_WORKING")) finishAsk = false;
  let html = "";
  if (DEMO) html += `<div class="demo">${esc(T.demo)}</div>`;
  if (screen === "loading") html += `<div class="card"><p class="muted">${esc(T.reading)}</p></div>`;
  else if (screen === "signin") html += signInHtml();
  else if (screen === "forgot") html += forgotHtml();
  else if (screen === "reset") html += resetHtml();
  else if (screen === "noteam") html += `<div class="card"><h1>${esc(APP_NAME)}</h1><p>${esc(T.noTeam)}</p><div class="row"><button class="btn outline" data-act="signout">${esc(T.signOut)}</button></div><div class="row"><button class="btn text" data-act="to-delete">${esc(T.deleteLogin)}</button></div></div>`;
  else if (screen === "delete") html += deleteHtml();
  else html += homeHtml();
  if (sheet) html += sheetHtml();
  else if (finishAsk) html += finishSheetHtml();
  // Keep what was typed: the sign-in screens re-render only on a message or a busy change, so values are restored.
  const typed = {};
  ["email", "password", "code", "p1", "p2", "delpw"].forEach((id) => { const e = document.getElementById(id); if (e) typed[id] = e.value; });
  if (html === lastHtml) return;
  lastHtml = html;
  app.innerHTML = html;
  Object.entries(typed).forEach(([id, v]) => { const e = document.getElementById(id); if (e && !e.value) e.value = v; });
}

function notice(m) { return m ? `<div class="notice ${m.tone}">${esc(m.text)}</div>` : ""; }

function signInHtml() {
  return `<div class="hero"><div class="kicker">${esc(APP_NAME)}</div><div class="big">${esc(T.signInTitle)}</div><div class="line">${esc(T.signInLine)}</div></div>
  <div class="card">
    <label for="email">${esc(T.email)}</label><input id="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" placeholder="you@example.com">
    <label for="password">${esc(T.password)}</label><input id="password" type="password" autocomplete="current-password">
    ${notice(msg)}
    <div class="row"><button class="btn primary" data-act="signin" ${busy ? "disabled" : ""}>${esc(busy ? T.oneMoment : T.signIn)}</button></div>
    <div class="row"><button class="btn text" data-act="to-forgot">${esc(T.forgot)}</button></div>
  </div>
  <p class="foot"><a href="${PRIVACY_URL}">${esc(T.privacy)}</a><br>${esc(T.ukTime)}</p>`;
}

function forgotHtml() {
  return `<div class="hero"><div class="kicker">${esc(APP_NAME)}</div><div class="big">${esc(T.forgotTitle)}</div><div class="line">${esc(T.forgotLine)}</div></div>
  <div class="card">
    <label for="email">${esc(T.email)}</label><input id="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" placeholder="you@example.com">
    ${notice(msg)}
    <div class="row"><button class="btn primary" data-act="send-code" ${busy ? "disabled" : ""}>${esc(busy ? T.sending : T.emailCode)}</button></div>
    <div class="row"><button class="btn text" data-act="to-signin">${esc(T.backToSignIn)}</button></div>
  </div>`;
}

function resetHtml() {
  return `<div class="hero"><div class="kicker">${esc(APP_NAME)}</div><div class="big">${esc(T.resetTitle)}</div><div class="line">${esc(T.resetLine)}</div></div>
  <div class="card">
    ${notice(msg)}
    <label for="code">${esc(T.codeFromEmail)}</label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="${esc(T.codeHint)}">
    <label for="p1">${esc(T.newPassword)}</label><input id="p1" type="password" autocomplete="new-password" placeholder="${esc(T.atLeast)}">
    <label for="p2">${esc(T.newPasswordAgain)}</label><input id="p2" type="password" autocomplete="new-password">
    <div class="row"><button class="btn primary" data-act="reset" ${busy ? "disabled" : ""}>${esc(busy ? T.oneMoment : T.setPassword)}</button></div>
    <div class="row"><button class="btn text" data-act="to-forgot">${esc(T.sendAgain)}</button></div>
  </div>`;
}

function homeHtml() {
  const now = Date.now();
  const events = effectiveEvents();
  const st = R.state(events, now);
  const sess = R.sessions(events);
  // The LAST shift with no finish, as the app's Home (audit 27-11-26 B9: the page took the first). Used only while
  // R.state says working, which already rules out a clock in older than the fourteen hours.
  const open = R.openSession(sess);
  const weekStart = R.weekStartIso(now, zone);
  const weekMinutes = sess.filter((s) => s.outMillis !== null && R.dayIso(s.inMillis, zone) >= weekStart).reduce((a, s) => a + R.workedMinutes(s), 0);
  const first = (view?.me?.name ?? "").split(" ")[0] || "there";
  const initial = first.slice(0, 1).toUpperCase();
  // This person's rows only: another person's wait on this phone with nothing of them shown (R.rowsOf).
  const mine = R.rowsOf(queue, view?.me?.id);
  const waiting = mine.filter((r) => !r.refused).length;
  const refused = mine.filter((r) => r.refused);
  const strays = R.unclaimed(queue);
  const what = (r) => `${T.kinds[r.kind] ?? r.kind}, ${fmtDay.format(new Date(r.atMillis))} ${fmtTime.format(new Date(r.atMillis))}`;
  // Off while a location is read or a tap is being saved (03-11-26): a second tap must not become a second event.
  const off = busy || tapping ? "disabled" : "";
  let tile;
  if (st === "NOT_WORKING") {
    // The undo sits where Finish was, for ten minutes, as on the app's Home (R.undoableFinish; server 0012).
    const undo = R.undoableFinish(events, now);
    tile = `<div class="state"><span class="dot"></span>${esc(T.notClockedIn)}</div><h1>${esc(T.hi(first))}</h1>
      ${undo ? `<div class="row undo"><p class="small">${esc(T.finishedAt(fmtTime.format(new Date(undo.atMillis))))}</p><button class="btn tonal" data-act="undo-finish" data-id="${esc(undo.id)}" ${off}>${esc(T.carryOn)}</button></div>` : ""}
      <div class="row"><button class="btn primary" data-act="clock-in" ${off}>${esc(T.clockIn)}</button></div>`;
  } else {
    const onBreak = st === "ON_BREAK";
    const soFar = open ? R.workedSoFarMinutes(open, now) : 0;
    // Rounded down like every total (R.breakMinutes); a first break still under a minute says so, as the app does.
    const breaksText = !open || open.breakMs <= 0 ? T.noneYet : R.breakMinutes(open) > 0 ? R.hoursText(R.breakMinutes(open)) : T.underMinute;
    tile = `<div class="state ${onBreak ? "warn" : "good"}"><span class="dot"></span>${esc(onBreak ? T.onBreak : T.onShift)}</div>
      <div class="figure">${esc(R.hoursText(soFar))}</div><p class="muted">${esc(T.workedSoFar)}</p>
      <div class="stats"><div class="stat"><div class="l">${esc(T.started)}</div><div class="v">${open ? esc(fmtTime.format(new Date(open.inMillis))) : ""}</div></div><div class="stat"><div class="l">${esc(T.breaks)}</div><div class="v">${esc(breaksText)}</div></div></div>
      <div class="row"><button class="btn tonal" data-act="${onBreak ? "break-end" : "break"}" ${off}>${esc(onBreak ? T.endBreak : T.takeBreak)}</button><button class="btn primary" data-act="finish" ${off}>${esc(T.finish)}</button></div>`;
  }
  return `<div class="hero"><div class="kicker"><span>${esc(T.home)} · ${esc(fmtDay.format(new Date(now)).toUpperCase())}</span><span class="face" aria-label="${esc(view?.me?.name ?? "")}">${esc(initial)}</span></div>
    <div class="big">${esc(R.hoursText(weekMinutes))}</div><div class="line">${esc(T.workedWeek)}</div></div>
  <div class="card">${tile}
    ${note ? `<div class="notice info">${esc(note)}<button class="dismiss" data-act="note-ok">${esc(T.ok)}</button></div>` : ""}
    ${waiting ? `<div class="notice warn">${esc(T.waiting(waiting))}</div>` : ""}
    ${refused.map((r) => `<div class="notice bad">${esc(r.refused)}<button class="dismiss" data-act="dismiss" data-id="${esc(r.id)}">${esc(T.ok)}</button></div>`).join("")}
    ${strays.map((r) => `<div class="notice warn">${esc(T.unclaimed(what(r)))}<button class="dismiss" data-act="dismiss" data-id="${esc(r.id)}">${esc(T.ok)}</button></div>`).join("")}
  </div>
  ${isIos && !standalone ? `<div class="card install"><strong>${esc(T.installTitle)}</strong><p class="small muted">${esc(T.installIos)}</p></div>` : ""}
  <p class="foot">${esc(T.signedInAs(view?.email ?? ""))} · <button data-act="signout">${esc(T.signOut)}</button><br><a href="${PRIVACY_URL}">${esc(T.privacy)}</a> · <button data-act="to-delete">${esc(T.deleteAccount)}</button><br>${esc(T.ukTime)}</p>`;
}

// Delete my account (27-10-26, HR_SPEC 12a): what goes, what stays, the password again, and a red confirm.
function deleteHtml() {
  const company = view?.company?.name;
  // An owner: hand over, or ask us to close the company (the server refuses an active owner's delete).
  if (view?.me?.role === "OWNER") {
    const body = `Please close my company on ${APP_NAME}.\n\nCompany: ${company ?? ""}\nCompany id: ${view.company?.id ?? ""}\n`
      + `Owner: ${view.me.name} (${view.email ?? ""})\n\nI understand that the company, its records and its staff's logins will be deleted, `
      + "and that I keep what the law asks me to keep first.";
    const href = `mailto:support@reimel.xyz?subject=${encodeURIComponent(`${APP_NAME}: close my company`)}&body=${encodeURIComponent(body)}`;
    return `<div class="hero"><div class="kicker">${esc(APP_NAME)}</div><div class="big">${esc(T.deleteTitle)}</div></div>
  <div class="card">
    <p>${esc(T.ownerDeleteIntro(company ?? ""))}</p>
    <p class="muted">${esc(T.ownerHandOver)}</p>
    <p class="muted">${esc(T.ownerClose)}</p>
    <div class="row"><a class="btn danger" href="${esc(href)}">${esc(T.closeCompany)}</a></div>
    <div class="row"><button class="btn text" data-act="keep-account">${esc(T.keepAccount)}</button></div>
  </div>`;
  }
  return `<div class="hero"><div class="kicker">${esc(APP_NAME)}</div><div class="big">${esc(T.deleteTitle)}</div></div>
  <div class="card">
    <p>${esc(T.deleteIntro)}</p>
    <p class="head">${esc(T.deleteGoesTitle)}</p>
    <ul class="list">${(company ? T.deleteGoes : T.deleteGoesNoTeam).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    ${company
      ? `<p class="head">${esc(T.deleteKeepsTitle(company))}</p><p class="muted">${esc(T.deleteStays(company))}</p><p class="muted">${esc(T.deleteTold)}</p>`
      : `<p class="muted">${esc(T.deleteStaysNoTeam)}</p>`}
    <label for="delpw">${esc(T.yourPassword)}</label><input id="delpw" type="password" autocomplete="current-password">
    ${notice(msg)}
    <div class="row"><button class="btn danger" data-act="delete" ${busy ? "disabled" : ""}>${esc(busy ? T.oneMoment : T.deleteConfirm)}</button></div>
    <div class="row"><button class="btn text" data-act="keep-account" ${busy ? "disabled" : ""}>${esc(T.keepAccount)}</button></div>
  </div>`;
}

function sheetHtml() {
  const code = pendingCode;
  return `<div class="sheet-back" data-act="sheet-close"><div class="sheet"><h2>${esc(T.sheetTitle)}</h2><p>${esc(code ? T.codeReady : T.sheetLine)}</p>
    ${code ? `<div class="row"><button class="btn primary" data-act="clock-in-code">${esc(T.clockInHere)}</button></div>` : ""}
    <div class="row"><button class="btn ${code ? "tonal" : "primary"}" data-act="scan">${esc(T.scan)}</button></div>
    ${photoOffer ? `<div class="row"><label class="btn tonal">${esc(T.takePhoto)}<input type="file" accept="image/*" capture="environment" data-photo hidden></label></div>` : ""}
    <div class="row"><button class="btn ${photoOffer || code ? "text" : "tonal"}" data-act="cant-scan">${esc(T.cantScan)}</button></div>
    <p class="small muted">${esc(T.cantScanNote)}</p></div></div>`;
}

/** "Finish your shift?" (03-11-26), the app's question: the time is now, and Finish records the moment it is tapped. */
function finishSheetHtml() {
  return `<div class="sheet-back" data-act="finish-no"><div class="sheet"><h2>${esc(T.finishAsk)}</h2><p>${esc(T.finishAt(fmtTime.format(new Date())))}</p>
    <div class="row"><button class="btn primary" data-act="finish-yes">${esc(T.finishYes)}</button></div>
    <div class="row"><button class="btn text" data-act="finish-no">${esc(T.notYet)}</button></div></div></div>`;
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]");
  if (!a) return;
  // The backdrop closes a sheet, but not on the second tap of the double tap that opened it (03-11-26).
  if (a.classList.contains("sheet-back") && (e.target !== a || Date.now() - sheetAt < TAP_HOLD_MS)) return;
  act(a.dataset.act, a);
});
document.addEventListener("change", (e) => {
  if (e.target.matches?.("[data-photo]")) readPhoto(e.target.files?.[0]);
});
// Safari on an iPhone gives a tapped element its :active look (the buttons' press feedback, index.html) only on a page
// that listens for touches, and the grey tap flash is switched off; this empty listener is what turns it on.
document.addEventListener("touchstart", () => {}, { passive: true });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  if (screen === "signin") act("signin");
  else if (screen === "forgot") act("send-code");
  else if (screen === "reset") act("reset");
});
// The running figure ticks, as the app's does.
setInterval(() => { if (screen === "home" && !sheet && !finishAsk) render(); }, 30000);

// 🚨 Never inside another site's frame, where a hidden page could take a worker's taps (audit 01-11-26 W-h5): the CSP
// is a meta tag, which cannot say frame-ancestors, so the page itself declines.
if (window.top === window.self) start();
