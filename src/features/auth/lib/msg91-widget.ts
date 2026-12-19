/** MSG91 OTP widget, as the Giddh Panel loads it (decision D2). */
export const MSG91_WIDGET_SCRIPT_URL = "https://verify.msg91.com/otp-provider.js";

type Msg91WidgetResult = { type?: string; message?: unknown };

type Msg91WidgetConfig = {
  widgetId: string;
  tokenAuth: string;
  success: (data: Msg91WidgetResult) => void;
  failure: (error: unknown) => void;
};

declare global {
  interface Window {
    initSendOTP?: (config: Msg91WidgetConfig) => void;
  }
}

let loading: Promise<void> | undefined;

/** Loads the widget script once per page. Rejects if it fails to load. */
export function loadMsg91Widget(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("browser only"));
  if (window.initSendOTP) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = MSG91_WIDGET_SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.initSendOTP ? resolve() : reject(new Error("widget missing")));
    script.onerror = () => reject(new Error("widget failed to load"));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

/** The widget's access token is `data.message` on success (decision D2). */
export function accessTokenFrom(data: Msg91WidgetResult): string | null {
  return typeof data.message === "string" && data.message.trim() ? data.message : null;
}

/** Opens the widget; resolves with the access token, or rejects on failure. */
export function openMsg91Widget(widgetId: string, tokenAuth: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!window.initSendOTP) {
      reject(new Error("widget not loaded"));
      return;
    }
    window.initSendOTP({
      widgetId,
      tokenAuth,
      success: (data) => {
        const token = accessTokenFrom(data);
        if (token) resolve(token);
        else reject(new Error("widget returned no token"));
      },
      failure: reject,
    });
  });
}
