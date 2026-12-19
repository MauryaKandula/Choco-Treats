import { BusinessConfig, TrackedOrder } from '../types/index.ts';

export type DocumentKind = 'acknowledgement' | 'invoice' | 'receipt' | 'packing_slip';

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveCustomerDocumentKind(order: TrackedOrder): DocumentKind {
  if (order.paymentStatus === 'paid') return 'receipt';
  if (order.currentStage === 'Pending') return 'acknowledgement';
  return 'invoice';
}

export function buildOrderDocumentHtml(
  order: TrackedOrder,
  kind: DocumentKind,
  config: BusinessConfig
): string {
  const titleMap: Record<DocumentKind, string> = {
    acknowledgement: 'Order Acknowledgement',
    invoice: 'Order Invoice',
    receipt: 'Paid Payment Receipt',
    packing_slip: 'Studio Dispatch Packing Slip',
  };

  const docTitle = titleMap[kind];
  const refPrefix =
    kind === 'receipt'
      ? 'RCPT'
      : kind === 'invoice'
      ? 'INV'
      : kind === 'packing_slip'
      ? 'PACK'
      : 'ACK';
  const docNumber = `${refPrefix}-${order.orderId}`;
  const isPackingSlip = kind === 'packing_slip';
  const dateDisplay = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHtml = order.items
    .map((it, idx) => {
      const lineTotal = (it.unitPrice || 0) * (it.quantity || 0);
      return `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e5d8c5;">${idx + 1}</td>
          <td style="padding:10px;border-bottom:1px solid #e5d8c5;">
            <strong>${escapeHtml(it.name)}</strong>
            ${it.packLabel ? `<div style="font-size:12px;color:#593829;">${escapeHtml(it.packLabel)}</div>` : ''}
            ${it.selectedWrapper ? `<div style="font-size:11px;color:#593829;">Wrapper: ${escapeHtml(it.selectedWrapper)}</div>` : ''}
            ${it.customizationNotes ? `<div style="font-size:11px;color:#593829;">Note: ${escapeHtml(it.customizationNotes)}</div>` : ''}
          </td>
          <td style="padding:10px;border-bottom:1px solid #e5d8c5;text-align:right;font-family:monospace;">${escapeHtml(it.quantity)}</td>
          ${
            isPackingSlip
              ? ''
              : `<td style="padding:10px;border-bottom:1px solid #e5d8c5;text-align:right;font-family:monospace;">₹${escapeHtml(it.unitPrice)}</td>
                 <td style="padding:10px;border-bottom:1px solid #e5d8c5;text-align:right;font-family:monospace;font-weight:bold;">₹${escapeHtml(lineTotal)}</td>`
          }
        </tr>
      `;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)} — ${escapeHtml(order.orderId)} | Choco by Ammu</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #21130F; background: #FAF5EC; margin: 0; padding: 24px; }
    .sheet { max-width: 760px; margin: 0 auto; background: #FFFDF9; border: 1px solid #C4A477; border-radius: 16px; padding: 32px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #21130F; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 26px; font-weight: 700; color: #21130F; margin: 0; }
    .muted { color: #593829; font-size: 12px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; font-size: 13px; }
    .card { background: #FAF5EC; border: 1px solid #C4A477; border-radius: 10px; padding: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
    th { text-align: left; padding: 10px; background: #21130F; color: #FAF5EC; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
    .totals { max-width: 320px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .grand { border-top: 2px solid #21130F; font-size: 17px; font-weight: 700; padding-top: 8px; margin-top: 4px; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #C4A477; font-size: 11px; color: #593829; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <h1 class="brand">${escapeHtml(config.brandName)}</h1>
        <div class="muted">${escapeHtml(config.serviceableCity)} · https://chocobyammu.com</div>
        <div class="muted">Phone / WhatsApp: ${escapeHtml(config.businessPhone)}</div>
        ${
          config.emailConfirmed && config.ownerEmail
            ? `<div class="muted">Email: ${escapeHtml(config.ownerEmail)}</div>`
            : ''
        }
      </div>
      <div style="text-align:right;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#593829;font-weight:700;">${escapeHtml(docTitle)}</div>
        <div style="font-family:monospace;font-size:15px;font-weight:700;margin-top:4px;">${escapeHtml(docNumber)}</div>
        <div class="muted">Order Ref: ${escapeHtml(order.orderId)}</div>
        <div class="muted">Issued: ${escapeHtml(dateDisplay)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div style="font-size:11px;text-transform:uppercase;color:#593829;font-weight:700;margin-bottom:6px;">Customer & Fulfilment</div>
        <div><strong>${escapeHtml(order.customerName)}</strong></div>
        <div>Phone: ${escapeHtml(order.phone)}</div>
        <div>Method: ${escapeHtml(order.fulfillmentType === 'pickup' ? 'Studio Self-Pickup' : 'Visakhapatnam Local Delivery')}</div>
        <div>Area: ${escapeHtml(order.locality)}${order.pincode ? ` (${escapeHtml(order.pincode)})` : ''}</div>
        ${order.address ? `<div>Address: ${escapeHtml(order.address)}</div>` : ''}
        ${order.landmark ? `<div>Landmark: ${escapeHtml(order.landmark)}</div>` : ''}
      </div>
      <div class="card">
        <div style="font-size:11px;text-transform:uppercase;color:#593829;font-weight:700;margin-bottom:6px;">Preparation & Payment</div>
        <div>Stage: <strong>${escapeHtml(order.currentStage)}</strong></div>
        <div>Payment Method: ${escapeHtml(order.paymentMethod)}</div>
        <div>Payment Status: <strong>${escapeHtml(order.paymentStatus.toUpperCase())}</strong></div>
        ${order.paymentReference ? `<div>Payment Ref: ${escapeHtml(order.paymentReference)}</div>` : ''}
        <div>Required Date: ${escapeHtml(order.requiredDate)}</div>
        ${order.deliverySlot ? `<div>Delivery Slot: ${escapeHtml(order.deliverySlot)}</div>` : ''}
        ${order.assignedTo ? `<div>Assigned To: ${escapeHtml(order.assignedTo)}</div>` : ''}
        ${order.courierTrackingRef ? `<div>Dispatch Ref: ${escapeHtml(order.courierTrackingRef)}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:40px;">#</th>
          <th>Product & Pack</th>
          <th style="text-align:right;width:70px;">Packs</th>
          ${
            isPackingSlip
              ? ''
              : `<th style="text-align:right;width:90px;">Unit (INR)</th>
                 <th style="text-align:right;width:100px;">Amount</th>`
          }
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    ${
      order.giftCard?.enabled
        ? `<div class="card" style="margin-bottom:18px;">
            <div style="font-size:11px;text-transform:uppercase;color:#593829;font-weight:700;">Bespoke Gift Card (${escapeHtml(order.giftCard.occasion)} · ${escapeHtml(order.giftCard.theme)})</div>
            <p style="font-style:italic;margin:6px 0;">“${escapeHtml(order.giftCard.message)}”</p>
            <div class="muted">To: ${escapeHtml(order.giftCard.recipientName || '—')} · From: ${escapeHtml(order.giftCard.senderName || '—')}</div>
          </div>`
        : ''
    }

    ${
      isPackingSlip
        ? `<div class="card"><strong>Packaging:</strong> ${escapeHtml(order.wrapperPreference)}<br/><strong>Studio Notes:</strong> ${escapeHtml(order.notes || 'Standard fresh batch')}</div>`
        : `<div class="totals">
            <div><span>Items Subtotal</span><span style="font-family:monospace;">₹${escapeHtml(order.subtotal)}</span></div>
            ${order.savings > 0 ? `<div><span>Tier Savings</span><span style="font-family:monospace;">-₹${escapeHtml(order.savings)}</span></div>` : ''}
            <div><span>Delivery Fee</span><span style="font-family:monospace;">${order.fulfillmentType === 'pickup' ? 'Free (Pickup)' : order.deliveryFee > 0 ? `₹${escapeHtml(order.deliveryFee)}` : 'Free / Studio Confirmed'}</span></div>
            <div class="grand"><span>Total Payable (INR)</span><span style="font-family:monospace;">₹${escapeHtml(order.grandTotal)}</span></div>
          </div>`
    }

    <div class="footer">
      Store in a cool, dry place away from direct sunlight. Prepared in a kitchen handling dairy, nuts, and coffee.<br/>
      Thank you for choosing ${escapeHtml(config.brandName)} · Enquiries & Support: ${escapeHtml(config.businessPhone)}
    </div>
  </div>
</body>
</html>`;
}

export function downloadOrderDocument(
  order: TrackedOrder,
  kind: DocumentKind,
  config: BusinessConfig
): void {
  const html = buildOrderDocumentHtml(order, kind, config);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ChocoByAmmu-${kind}-${order.orderId}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
