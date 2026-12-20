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
    invoice: 'Order Summary',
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

  const baseOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : config.domain || 'https://chocobyammu.com';
  const officialLogoUrl = `${baseOrigin.replace(/\/+$/, '')}/assets/aistudio/Logo_a55a2647.png`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)} — ${escapeHtml(order.orderId)} | Choco by Ammu</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif; color: #1A120E; background: #FFFFFF; margin: 0; padding: 24px; }
    .sheet { max-width: 760px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D6C9B8; border-radius: 10px; padding: 28px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 1.5px solid #1A120E; padding-bottom: 14px; margin-bottom: 18px; }
    .brand-lockup { display: flex; align-items: center; gap: 12px; }
    .brand-logo { width: 72px; height: 48px; object-fit: contain; border-radius: 6px; display: block; flex-shrink: 0; }
    .brand { font-size: 24px; font-weight: 700; color: #1A120E; margin: 0; font-family: Georgia, serif; line-height: 1.1; }
    .muted { color: #544236; font-size: 12px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; font-size: 13px; }
    .card { background: #FAF8F5; border: 1px solid #E3D9CC; border-radius: 8px; padding: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 18px; }
    th { text-align: left; padding: 9px 10px; background: #F4EFE8; color: #1A120E; border-bottom: 1.5px solid #1A120E; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }
    .totals { max-width: 320px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .grand { border-top: 1.5px solid #1A120E; font-size: 16px; font-weight: 700; padding-top: 8px; margin-top: 4px; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #D6C9B8; font-size: 11px; color: #544236; text-align: center; }
    @media print { body { background: #FFFFFF; padding: 0; } .sheet { border: none; padding: 0; } .card { background: #FFFFFF; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div class="brand-lockup">
        <img src="${escapeHtml(officialLogoUrl)}" alt="${escapeHtml(config.brandName)} logo" width="72" height="48" class="brand-logo" />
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
      Amounts shown are in INR per pack. This document is an order summary/receipt and not a GST tax invoice.<br/>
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
