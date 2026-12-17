/**
 * Opens the browser's print dialog. The print stylesheet hides everything
 * except the element carrying `.resume-print-root`, so the resulting PDF
 * matches the live preview and keeps selectable, ATS-readable text.
 */
export function exportResumePdf(): void {
  window.print();
}
