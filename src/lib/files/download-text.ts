/** Spreadsheet apps read the text as UTF-8 only with this mark in front. */
const BYTE_ORDER_MARK = "\uFEFF";

/** Saves text as a file on this device. */
export function downloadCsv(name: string, text: string): void {
  const url = URL.createObjectURL(
    new Blob([BYTE_ORDER_MARK + text], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
