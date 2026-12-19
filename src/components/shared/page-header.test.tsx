import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TEST_IDS } from "@/constants/test-ids";

import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders a level-1 title and its hint", () => {
    render(<PageHeader title="Petty cash" hint="Your claims will appear here." />);
    expect(screen.getByRole("heading", { level: 1, name: "Petty cash" })).toBeInTheDocument();
    expect(screen.getByTestId(TEST_IDS.pageHint)).toHaveTextContent(
      "Your claims will appear here.",
    );
  });
});
