import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_CONFIG } from "@/config/app";
import { TEST_IDS } from "@/constants/test-ids";
import { formatMessage, messages } from "@/messages";

import { VerifyOtpForm } from "./verify-otp-form";

const { verifyOtp } = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../api", () => ({ authApi: { verifyOtp, resendOtp: vi.fn() } }));

afterEach(cleanup);

describe("VerifyOtpForm", () => {
  it("shows a placeholder in the code field", () => {
    render(<VerifyOtpForm />);
    expect(screen.getByTestId(TEST_IDS.otpInput)).toHaveAttribute(
      "placeholder",
      messages.auth.otpPlaceholder,
    );
  });

  it("keeps digits only and asks for a full code before sending", async () => {
    const user = userEvent.setup();
    render(<VerifyOtpForm />);
    await user.type(screen.getByTestId(TEST_IDS.otpInput), "1a2");
    expect(screen.getByTestId(TEST_IDS.otpInput)).toHaveValue("12");
    await user.click(screen.getByTestId(TEST_IDS.otpSubmit));
    const { minLength: min, maxLength: max } = APP_CONFIG.otp;
    expect(screen.getByRole("alert")).toHaveTextContent(
      formatMessage(messages.auth.otpInvalid, { min, max }),
    );
    expect(verifyOtp).not.toHaveBeenCalled();
  });
});
