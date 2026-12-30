/**
 * Puts the tip of `main` live on Embarko and waits until Embarko says the new
 * version is serving (decision D20). `.github/workflows/deploy.yml` runs it
 * after CI passes on `main`.
 *
 *   node scripts/deploy-embarko.mjs --dry-run   package only, upload nothing
 *   node scripts/deploy-embarko.mjs             deploy; needs EMBARKO_DEPLOY_TOKEN
 *
 * It packages the commit, not the folder: files that are not committed never
 * leave the machine. It stops when the version that is live did not come from git
 * (D22), unless REPLACE_LIVE_VERSION names that version.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { checkLiveVersion, WORKFLOW_AGENT } from "./live-version.mjs";

const EMBARKO_API = "https://ship.embarko.ai";
const APP_NAME = "staff-portal";
const LIVE_URL = "https://staff.giddh.com";
const LIVE_CHECK_PATH = "/login";
const MAIN_REF = "refs/heads/main";
const TOKEN_ENV = "EMBARKO_DEPLOY_TOKEN";
const REPLACE_ENV = "REPLACE_LIVE_VERSION";
const DASHBOARD_URL = "https://embarko.ai/app";
const HTTP_OK = 200;
const HTTP_CONFLICT = 409;
const CURL_TIMED_OUT = 28;
const STATUS_ERRORS_ALLOWED = 5;

/** Committed files the running app does not need. The same list the hand deploys used. */
const LEFT_OUT = [".claude", ".env*", ".github", ".husky", ".mcp.json", "docs", "e2e"];
/** Never upload a file that looks like it holds a secret, whatever the list above says. */
const SECRET_FILE = /(^|\/)\.env|credentials|\.pem$|\.key$/i;

const POLL_EVERY_MS = 10_000;
const BUILD_LIMIT_MS = 15 * 60_000;
const REQUEST_LIMIT_MS = 30_000;
const UPLOAD_LIMIT_SECONDS = "180";
const LIVE_CHECK_TRIES = 6;
const LIST_TRIES = 3;
const NOTE_MAX_LENGTH = 300;

const dryRun = process.argv.includes("--dry-run");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Thrown, not exited, so the temporary folder is always removed. */
class DeployStopped extends Error {}

function stop(message) {
  throw new DeployStopped(message);
}

/** Header values must be plain one-line ASCII. */
function headerSafe(value) {
  return value
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NOTE_MAX_LENGTH);
}

/** A merge commit's own subject says only "Merge pull request"; its body starts with the PR title. */
function deployNote() {
  const subject = git("log", "-1", "--format=%s");
  const firstBodyLine = git("log", "-1", "--format=%b")
    .split("\n")
    .find((line) => line.trim());
  const pullRequest = /^Merge pull request (#\d+)/.exec(subject);
  const note = pullRequest && firstBodyLine ? `${firstBodyLine} (${pullRequest[1]})` : subject;
  return headerSafe(note) || "Deploy from main";
}

function packageCommit(archivePath) {
  const exclusions = LEFT_OUT.map((entry) => `:(exclude)${entry}`);
  git("archive", "--format=tar.gz", "-o", archivePath, "HEAD", "--", ".", ...exclusions);
  const files = execFileSync("tar", ["-tzf", archivePath], { encoding: "utf8" })
    .split("\n")
    .filter((entry) => entry && !entry.endsWith("/"));
  const secrets = files.filter((entry) => SECRET_FILE.test(entry));
  if (secrets.length > 0) stop(`the package holds files that look secret: ${secrets.join(", ")}`);
  if (!files.includes("package.json")) stop("the package has no package.json at the top");
  return files;
}

async function embarko(pathname, token) {
  const response = await fetch(`${EMBARKO_API}${pathname}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
  });
  const body = (await response.json().catch(() => null)) ?? {};
  return { status: response.status, body };
}

/** Embarko's deployments, newest first. No answer means no deploy: it can't be checked then. */
async function readDeployments(token) {
  let problem = "";
  for (let attempt = 1; attempt <= LIST_TRIES; attempt += 1) {
    if (attempt > 1) await wait(POLL_EVERY_MS);
    try {
      const { status, body } = await embarko(`/api/apps/${APP_NAME}/deployments`, token);
      if (status === HTTP_OK && Array.isArray(body.deployments)) return body.deployments;
      problem = `HTTP ${status}`;
      if (status < 500) break;
    } catch (error) {
      problem = error.name;
    }
  }
  return stop(`could not read what is live on Embarko (${problem}). Nothing was uploaded.`);
}

/** Is this commit the one being deployed, or an earlier one it is built on? */
function isIncluded(shortSha) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", `${shortSha}^{commit}`, "HEAD"], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

/** Stops unless the live version may be replaced. Answers its deployment id. */
async function mayReplaceLive(token) {
  const agreed = (process.env[REPLACE_ENV] ?? "").trim();
  const { live, problem, replaced } = checkLiveVersion(
    await readDeployments(token),
    isIncluded,
    agreed,
  );
  if (problem) {
    stop(
      `${problem}. Nothing was uploaded, and the live site is unchanged. Bring the live code ` +
        `into git first (docs/20-deployment.md, "When the live version is not in git").`,
    );
  }
  if (replaced) console.log(`::warning::Replacing ${live.version}, as asked for this run.`);
  return live.id;
}

/** curl, as the hand deploys did. The key goes in a private file, not on the command line. */
function upload(archivePath, workDir, token, version, note, base) {
  const headerFile = path.join(workDir, "headers");
  writeFileSync(headerFile, `Authorization: Bearer ${token}\n`, { mode: 0o600 });
  let raw;
  try {
    raw = execFileSync(
      "curl",
      [
        "--silent",
        "--show-error",
        "--max-time",
        UPLOAD_LIMIT_SECONDS,
        "--request",
        "POST",
        `${EMBARKO_API}/apps`,
        "--header",
        `@${headerFile}`,
        "--header",
        `X-App-Name: ${APP_NAME}`,
        "--header",
        `X-Agent-Name: ${process.env.GITHUB_ACTIONS ? WORKFLOW_AGENT : "deploy-script"}`,
        "--header",
        `X-App-Version: ${version}`,
        "--header",
        `X-Deploy-Note: ${note}`,
        "--header",
        // Embarko refuses the upload (409) if something else went live since it was checked.
        `X-Base-Deployment: ${base}`,
        "--form",
        `source=@${archivePath}`,
        "--write-out",
        "\n%{http_code}",
      ],
      { encoding: "utf8" },
    );
  } catch (error) {
    if (error.status === CURL_TIMED_OUT) {
      stop(
        `no answer from Embarko within ${UPLOAD_LIMIT_SECONDS} seconds. The upload may still ` +
          `have been accepted: look at ${DASHBOARD_URL} before running this again.`,
      );
    }
    stop(
      `the upload did not reach Embarko. ${String(error.stderr ?? "").trim() || "curl failed."}`,
    );
  } finally {
    rmSync(headerFile, { force: true });
  }
  const cut = raw.lastIndexOf("\n");
  const status = Number(raw.slice(cut + 1));
  let body = {};
  try {
    body = JSON.parse(raw.slice(0, cut)) ?? {};
  } catch {
    // Not JSON: the status alone is reported below.
  }
  return { status, body };
}

async function waitUntilLive(deploymentId, token) {
  const deadline = Date.now() + BUILD_LIMIT_MS;
  let last = "";
  let refused = 0;
  while (Date.now() < deadline) {
    await wait(POLL_EVERY_MS);
    let reply;
    try {
      reply = await embarko(`/api/apps/${APP_NAME}/deployments/${deploymentId}`, token);
    } catch (error) {
      console.log(`  could not read the status (${error.name}); trying again`);
      continue;
    }
    if (reply.status < 200 || reply.status > 299) {
      refused += 1;
      console.log(`  Embarko answered HTTP ${reply.status} to the status question`);
      if (reply.status < 500 || refused >= STATUS_ERRORS_ALLOWED) {
        stop(
          `could not follow deployment ${deploymentId} (HTTP ${reply.status}). It may still go ` +
            `live: look at ${DASHBOARD_URL}.`,
        );
      }
      continue;
    }
    refused = 0;
    const { status, terminal, isCurrent, errorDetail, version } = reply.body;
    if (status && status !== last) console.log(`  ${status}`);
    last = status ?? last;
    if (!terminal) continue;
    if (status === "success" && isCurrent) return version;
    stop(
      `Embarko did not put it live (${status}${errorDetail ? `: ${errorDetail}` : ""}). ` +
        `The version that was live before is still serving. Build log: ` +
        `${EMBARKO_API}/apps/${APP_NAME}/logs?stream=stderr`,
    );
  }
  stop(`Embarko was still building after ${BUILD_LIMIT_MS / 60_000} minutes. Check its dashboard.`);
}

async function liveSiteAnswers() {
  for (let attempt = 1; attempt <= LIVE_CHECK_TRIES; attempt += 1) {
    try {
      const response = await fetch(`${LIVE_URL}${LIVE_CHECK_PATH}`, {
        signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
      });
      if (response.ok) return true;
    } catch {
      // Tried again below.
    }
    await wait(POLL_EVERY_MS);
  }
  return false;
}

const commit = git("rev-parse", "HEAD");
const shortCommit = commit.slice(0, 7);
/** Commit plus UTC time, as the hand deploys sent it: a second deploy of one commit gets its own label. */
const version = `${shortCommit}-${new Date().toISOString().slice(11, 16).replace(":", "")}`;
const note = deployNote();
const workDir = mkdtempSync(path.join(tmpdir(), "deploy-"));
const archivePath = path.join(workDir, "app.tar.gz");

try {
  const files = packageCommit(archivePath);
  const sizeKb = Math.round(statSync(archivePath).size / 1024);
  console.log(`Packaged ${shortCommit}: ${files.length} files, ${sizeKb} KB. Note: "${note}"`);

  if (dryRun) {
    console.log("Dry run: nothing was uploaded.");
  } else {
    const token = (process.env[TOKEN_ENV] ?? "").trim();
    if (!token) {
      stop(
        `${TOKEN_ENV} is not set. Add the Embarko key as a GitHub secret with that name ` +
          `(docs/20-deployment.md).`,
      );
    }

    // Only main goes live, and only its newest commit: an old run started again must not
    // put old code back. Going back to an older version is a rollback in Embarko.
    const mainTip = git("ls-remote", "origin", MAIN_REF).split(/\s+/)[0];
    if (mainTip !== commit) {
      stop(
        `${shortCommit} is not the newest commit on main (${mainTip.slice(0, 7)}). Nothing was uploaded.`,
      );
    }

    const base = await mayReplaceLive(token);
    const sent = upload(archivePath, workDir, token, version, note, base);
    if (sent.status < 200 || sent.status > 299 || !sent.body.app?.deploymentId) {
      const { code, error } = sent.body;
      // The run log of a public repository is public, and a "someone else put a newer
      // version live" answer names that person. Say where to read it instead.
      const detail =
        sent.status === HTTP_CONFLICT ? `Who and why: ${DASHBOARD_URL}` : (error ?? "");
      stop(
        `Embarko refused the upload (HTTP ${sent.status}${code ? `, ${code}` : ""}). ${detail}`.trim(),
      );
    }
    for (const warning of sent.body.warnings ?? []) {
      const replaced = warning.replaced?.version ? ` It replaced ${warning.replaced.version}.` : "";
      console.log(`::warning::Embarko: ${warning.code}.${replaced} Details: ${DASHBOARD_URL}`);
    }

    const deploymentId = sent.body.app.deploymentId;
    console.log(`Uploaded. Embarko is building deployment ${deploymentId}:`);
    const liveVersion = await waitUntilLive(deploymentId, token);

    const answers = await liveSiteAnswers();
    const summary = `${shortCommit} is live on ${LIVE_URL} as Embarko ${liveVersion} (${note})`;
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
    if (!answers)
      stop(`Embarko says it is live, but ${LIVE_URL}${LIVE_CHECK_PATH} did not answer.`);
  }
} catch (error) {
  if (!(error instanceof DeployStopped)) throw error;
  console.error(`Deploy stopped: ${error.message}`);
  process.exitCode = 1;
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
