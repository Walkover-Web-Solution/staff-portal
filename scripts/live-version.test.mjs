import { describe, expect, it } from "vitest";

import { checkLiveVersion } from "./live-version.mjs";

/** Shaped like Embarko's answer on 2026-12-30, newest first. */
const fromWorkflow = {
  version: "v17",
  appVersion: "ca51404-0718",
  agentName: "github-actions",
  hasSource: true,
};
const fromDashboard = {
  version: "v16",
  appVersion: "1798554207535",
  agentName: null,
  hasSource: true,
};
const live = (deployment, changes) => ({ ...deployment, ...changes, isCurrent: true });
const inGit = (commit) => commit === "ca51404";

describe("checkLiveVersion", () => {
  it("lets a deploy replace what the workflow put live from an earlier commit", () => {
    const current = live(fromWorkflow);
    expect(checkLiveVersion([current, fromDashboard], inGit)).toEqual({ live: current });
  });

  it("stops at an upload from the dashboard", () => {
    const { problem } = checkLiveVersion([live(fromDashboard), fromWorkflow], inGit);
    expect(problem).toBe("the live version, v16, was not deployed from git");
  });

  it("stops at a dashboard upload that was brought back with a rollback", () => {
    const rollback = live(fromDashboard, {
      version: "v18",
      agentName: "staff-portal",
      hasSource: false,
    });
    expect(checkLiveVersion([rollback, fromWorkflow, fromDashboard], inGit).problem).toContain(
      "v18, was not deployed from git",
    );
  });

  it("knows a rollback to, or a restart of, a workflow version", () => {
    const restart = live(fromWorkflow, {
      version: "v19",
      agentName: "claude-code",
      hasSource: false,
    });
    expect(checkLiveVersion([restart, fromWorkflow], inGit).problem).toBeUndefined();
    expect(checkLiveVersion([restart, fromDashboard], inGit).problem).toBeDefined();
  });

  it("does not trust an upload by hand that borrows a workflow label", () => {
    const byHand = live(fromWorkflow, { version: "v19", agentName: "claude-code" });
    expect(checkLiveVersion([byHand, fromWorkflow], inGit).problem).toBeDefined();
  });

  it("stops when the live commit is not part of the one being deployed", () => {
    const { problem } = checkLiveVersion([live(fromWorkflow)], () => false);
    expect(problem).toContain("commit ca51404, which is not part of this one");
  });

  it("replaces an upload only when a person names the version that is live", () => {
    const current = live(fromDashboard);
    expect(checkLiveVersion([current], inGit, "v16")).toEqual({ live: current, replaced: true });
    expect(checkLiveVersion([current], inGit, "v15").problem).toBe(
      "the live version is v16, not v15",
    );
  });

  it("stops when Embarko does not say what is live", () => {
    expect(checkLiveVersion([], inGit).problem).toBeDefined();
    expect(checkLiveVersion([fromWorkflow], inGit, "v17").problem).toBeDefined();
  });
});
