import { formatDate } from '@shared/workflow'

export interface PlacementLetterData {
  referenceNo: string
  studentName: string
  matrixNo: string
  course: string
  companyName: string
  companyAddress: string
  supervisorName: string
  startDate: string
  endDate: string
  issuedDate?: string
}

// Opens the printable placement letter in a new tab and starts the print dialog.
export function openPlacementConfirmationLetter(data: PlacementLetterData): void {
  const issued = formatDate(data.issuedDate || new Date().toISOString())

  const escapeHtml = (value: string) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Placement Confirmation ${escapeHtml(data.referenceNo)}</title>
  <style>
    body { font-family: "Manrope", "Segoe UI", system-ui, sans-serif; color: #012951; margin: 0; padding: 48px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #dd9933; padding-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 800; color: #012951; }
    .sub { font-size: 12px; color: #585f6b; margin-top: 2px; }
    .ref { text-align: right; font-size: 12px; color: #585f6b; }
    h1 { font-size: 22px; margin: 32px 0 12px; color: #012951; }
    p { font-size: 14px; line-height: 1.7; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin: 24px 0; font-size: 14px; }
    td { padding: 10px 14px; border: 1px solid #e4e7ec; }
    td.label { width: 34%; background: #f7f8fa; font-weight: 600; color: #012951; }
    .footer { margin-top: 48px; padding-top: 20px; border-top: 1px solid #e4e7ec; display: flex; justify-content: space-between; font-size: 12px; color: #585f6b; }
    .verify { font-family: ui-monospace, monospace; font-size: 11px; color: #012951; }
    @media print { body { padding: 24px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">UNIVERSITI SULTAN AZLAN SHAH</div>
      <div class="sub">Industrial Training &amp; Internship Management System (UIMS)</div>
    </div>
    <div class="ref">
      <div><strong>Ref:</strong> ${escapeHtml(data.referenceNo)}</div>
      <div><strong>Date:</strong> ${escapeHtml(issued)}</div>
    </div>
  </div>

  <h1>Confirmation of Industrial Training Placement</h1>
  <p>To Whom It May Concern,</p>
  <p>
    This letter confirms that the following student of Universiti Sultan Azlan Shah has been
    officially placed for industrial training through UIMS under the supervision of the faculty.
  </p>

  <table>
    <tr><td class="label">Student Name</td><td>${escapeHtml(data.studentName)}</td></tr>
    <tr><td class="label">Matrix Number</td><td>${escapeHtml(data.matrixNo)}</td></tr>
    <tr><td class="label">Programme</td><td>${escapeHtml(data.course)}</td></tr>
    <tr><td class="label">Host Company</td><td>${escapeHtml(data.companyName)}</td></tr>
    <tr><td class="label">Company Location</td><td>${escapeHtml(data.companyAddress || '-')}</td></tr>
    <tr><td class="label">Academic Supervisor</td><td>${escapeHtml(data.supervisorName)}</td></tr>
    <tr><td class="label">Training Period</td><td>${escapeHtml(formatDate(data.startDate))} – ${escapeHtml(formatDate(data.endDate))}</td></tr>
  </table>

  <p>
    Thank you for partnering with Universiti Sultan Azlan Shah in developing industry-ready graduates.
  </p>

  <div class="footer">
    <div>
      <div><strong>System-generated confirmation</strong></div>
      <div>Printed from UIMS record ${escapeHtml(data.referenceNo)}.</div>
    </div>
    <div style="text-align:right">
      <div>Issued by UIMS, Universiti Sultan Azlan Shah.</div>
    </div>
  </div>
  <script>window.onload = function() { window.print() }</script>
</body>
</html>`

  const popup = window.open('', '_blank')
  if (!popup) return
  popup.opener = null
  popup.document.open()
  popup.document.write(html)
  popup.document.close()
}
