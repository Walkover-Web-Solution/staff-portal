/** The name the Deploy workflow gives itself on Embarko. */
export const WORKFLOW_AGENT = "github-actions";

/** What the workflow sends as X-App-Version: the short commit and the UTC time. */
const WORKFLOW_VERSION = /^([0-9a-f]{7})-\d{4}$/;

/**
 * The upload a deployment got its code from. A rollback or a restart is listed as
 * a deployment of its own, with the version label of the upload it runs again and
 * no code kept for it (`hasSource: false`).
 */
function uploadBehind(live, deployments) {
  if (live.agentName === WORKFLOW_AGENT || live.hasSource !== false) return live;
  return deployments.find(
    (one) => one.agentName === WORKFLOW_AGENT && one.appVersion === live.appVersion,
  );
}

/**
 * Whether the version live on Embarko may be replaced (decision D22): only when the
 * Deploy workflow put it there from a commit that the new one is built on. Anything
 * else may be the only copy of someone's work, so a person has to name it.
 *
 * @param {object[]} deployments Embarko's list, newest first
 * @param {(commit: string) => boolean} isIncluded is this commit part of what is being deployed?
 * @param {string} replace the Embarko version a person agreed to replace, or ""
 * @returns {{ live?: object, problem?: string, replaced?: boolean }}
 */
export function checkLiveVersion(deployments, isIncluded, replace = "") {
  const live = deployments.find((one) => one.isCurrent);
  if (!live) return { problem: "Embarko does not say which version is live" };
  if (replace && replace !== live.version) {
    return { live, problem: `the live version is ${live.version}, not ${replace}` };
  }
  if (replace) return { live, replaced: true };

  const upload = uploadBehind(live, deployments);
  const commit =
    upload?.agentName === WORKFLOW_AGENT && WORKFLOW_VERSION.exec(upload.appVersion ?? "")?.[1];
  if (!commit) {
    return { live, problem: `the live version, ${live.version}, was not deployed from git` };
  }
  if (!isIncluded(commit)) {
    return {
      live,
      problem: `the live version, ${live.version}, is commit ${commit}, which is not part of this one`,
    };
  }
  return { live };
}
