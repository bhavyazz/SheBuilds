/**
 * Shared legal disclaimer + NALSA 15100 banner component.
 */
export function renderDisclaimerBanner() {
  return `
    <div style="margin-top: 16px; padding: 12px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; font-size: 0.78rem; color: #92400e; line-height: 1.5;">
      <strong>Legal Information Disclaimer:</strong> This is legal information, not formal legal advice, and does not guarantee legal outcomes. For free legal aid, call <a href="tel:15100" style="color:#92400e;font-weight:700;text-decoration:underline;">NALSA 15100</a> (<a href="https://nalsa.gov.in" target="_blank" style="color:#92400e;text-decoration:underline;">nalsa.gov.in</a>).
    </div>
  `;
}

