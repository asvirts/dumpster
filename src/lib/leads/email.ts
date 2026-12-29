/** Emails for the lead system, sent through Resend. */
import { BRAND } from '../constants';
import { formatPhone } from '../geo';
import type { LeadDetail } from './rules';

export interface LeadEnv {
  RESEND_API_KEY?: string;
  ADMIN_NOTIFY_EMAIL?: string;
  /** Printed in offer emails. US law (CAN-SPAM) requires it, so no offers go out without it. */
  BUSINESS_POSTAL_ADDRESS?: string;
  PUBLIC_SITE_URL?: string;
}

const FROM = `${BRAND.name} <leads@findadumpster.net>`;
const REPLY_TO = 'support@findadumpster.net';

export type EmailKind =
  | 'lead_confirm'
  | 'lead_offer'
  | 'lead_unlocked'
  | 'lead_refund'
  | 'lead_matched'
  | 'lead_no_match'
  | 'lead_admin'
  | 'lead_sold';

interface Email {
  to: string;
  subject: string;
  html: string;
  kind: EmailKind;
  leadId: string;
  operatorId?: string;
  headers?: Record<string, string>;
}

export function leadSiteUrl(env: LeadEnv): string {
  return (env.PUBLIC_SITE_URL || 'https://findadumpster.net').replace(/\/$/, '');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const tagValue = (value: string) => value.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 256);

export async function sendEmail(env: LeadEnv, email: Email): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    console.warn('[leads] RESEND_API_KEY not set; email skipped:', email.kind);
    return false;
  }
  // One more try after a short wait: most of these are sent once, with no later job to repeat them.
  const key = crypto.randomUUID();
  for (const waitMs of [0, 1000]) {
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': key,
        },
        body: JSON.stringify({
          from: FROM,
          to: [email.to],
          reply_to: REPLY_TO,
          // A newline in a header value would be rejected; names come from a public form.
          subject: email.subject.replace(/\s+/g, ' ').slice(0, 200),
          html: email.html,
          ...(email.headers ? { headers: email.headers } : {}),
          tags: [
            { name: 'site', value: 'dumpster' },
            { name: 'kind', value: email.kind },
            { name: 'lead_id', value: tagValue(email.leadId) },
            ...(email.operatorId ? [{ name: 'operator_id', value: tagValue(email.operatorId) }] : []),
          ],
        }),
      });
      if (res.ok) return true;
      const retry = res.status === 429 || res.status >= 500;
      console.error('[leads] Resend refused', email.kind, res.status, (await res.text()).slice(0, 300));
      if (!retry) return false;
    } catch (err) {
      console.error('[leads] Resend unreachable', email.kind, err);
    }
  }
  return false;
}

export interface LeadContact {
  name: string;
  email: string;
  phone: string;
  zip: string;
  notes: string | null;
}

const list = (rows: LeadDetail[]) =>
  `<ul>${rows
    .map((r) => `<li><strong>${escapeHtml(r.label)}:</strong> ${escapeHtml(r.value)}</li>`)
    .join('')}</ul>`;

const contactList = (c: LeadContact) =>
  `<ul>
    <li><strong>Name:</strong> ${escapeHtml(c.name)}</li>
    <li><strong>Phone:</strong> <a href="tel:+1${escapeHtml(c.phone)}">${escapeHtml(formatPhone(c.phone))}</a></li>
    <li><strong>Email:</strong> <a href="mailto:${escapeHtml(c.email)}">${escapeHtml(c.email)}</a></li>
    <li><strong>ZIP:</strong> ${escapeHtml(c.zip)}</li>
    ${c.notes ? `<li><strong>Notes:</strong> ${escapeHtml(c.notes)}</li>` : ''}
  </ul>`;

export function offerEmail(
  env: LeadEnv,
  o: {
    to: string;
    leadId: string;
    operatorId: string;
    operatorName: string;
    token: string;
    where: string;
    price: string;
    details: LeadDetail[];
    requestedYou: boolean;
  },
): Email {
  const site = leadSiteUrl(env);
  const url = `${site}/unlock/${o.token}`;
  const name = escapeHtml(o.operatorName);
  const price = escapeHtml(o.price);
  return {
    to: o.to,
    kind: 'lead_offer',
    leadId: o.leadId,
    operatorId: o.operatorId,
    subject: `Dumpster rental request in ${o.where}`,
    headers: {
      'List-Unsubscribe': `<${site}/api/unsubscribe?t=${o.token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    html: `
      <p>Hi ${name},</p>
      <p>${
        o.requestedYou
          ? `Someone asked for a quote from <strong>${name}</strong> on ${BRAND.name}.`
          : `Someone near you asked for a dumpster quote on ${BRAND.name}.`
      }</p>
      <p><strong>${escapeHtml(o.where)}</strong></p>
      ${list(o.details)}
      <p>The first hauler to unlock this request gets the customer’s name, phone and email, and
      nobody else does. It’s a one-time ${price}: no account, no subscription. If another
      hauler unlocks it first, any payment is refunded in full.</p>
      <p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#c23c00;color:#fff;font-weight:bold;text-decoration:none">See the request (${price} to unlock)</a></p>
      <hr style="border:none;border-top:1px solid #ddd;margin:24px 0" />
      <p style="color:#666;font-size:12px">
        You’re getting this because your business is listed on ${BRAND.name}
        (findadumpster.net), a directory of local dumpster companies. This is a commercial offer.
        <a href="${url}#stop">Stop sending me requests</a>.<br />
        ${BRAND.name} · ${escapeHtml(env.BUSINESS_POSTAL_ADDRESS ?? '')}
      </p>`,
  };
}

export function unlockedEmail(o: {
  to: string;
  leadId: string;
  operatorId: string;
  operatorName: string;
  where: string;
  details: LeadDetail[];
  contact: LeadContact;
}): Email {
  return {
    to: o.to,
    kind: 'lead_unlocked',
    leadId: o.leadId,
    operatorId: o.operatorId,
    subject: `Your dumpster lead in ${o.where}: ${o.contact.name}`,
    html: `
      <p>Hi ${escapeHtml(o.operatorName)},</p>
      <p>Thanks for your payment. This request is yours alone. Call soon: people usually book
      whoever reaches them first.</p>
      ${contactList(o.contact)}
      <p><strong>The job</strong></p>
      ${list(o.details)}
      <p>${BRAND.name}</p>`,
  };
}

export function refundEmail(o: {
  to: string;
  leadId: string;
  operatorId: string;
  operatorName: string;
  where: string;
  price: string;
}): Email {
  return {
    to: o.to,
    kind: 'lead_refund',
    leadId: o.leadId,
    operatorId: o.operatorId,
    subject: `Refunded: the request in ${o.where} is no longer available`,
    html: `
      <p>Hi ${escapeHtml(o.operatorName)},</p>
      <p>The dumpster request in ${escapeHtml(o.where)} was taken or closed just before your
      payment arrived, so we refunded your ${escapeHtml(o.price)} in full. It should show on your
      card in 5 to 10 days.</p>
      <p>${BRAND.name}</p>`,
  };
}

export function confirmationEmail(o: {
  to: string;
  leadId: string;
  name: string;
  where: string;
  cityUrl: string;
  offered: boolean;
}): Email {
  const cityLink = `<a href="${escapeHtml(o.cityUrl)}">haulers in ${escapeHtml(o.where)}</a>`;
  return {
    to: o.to,
    kind: 'lead_confirm',
    leadId: o.leadId,
    subject: 'We received your dumpster quote request',
    html: `
      <p>Hi ${escapeHtml(o.name)},</p>
      <p>${
        o.offered
          ? 'We’ve told local dumpster companies about your job, without your name or contact details. When one of them takes it, we give your details to that company only and email you its name.'
          : 'We’re looking for a local dumpster company to take your job. When one does, we give your details to that company only and email you its name.'
      }</p>
      <p>In a hurry? You can also call ${cityLink} directly.</p>
      <p>If nobody takes it within about two days, we’ll let you know.</p>
      <p>${BRAND.name}</p>`,
  };
}

export function matchedEmail(o: {
  to: string;
  leadId: string;
  name: string;
  operatorName: string;
  operatorPhone: string | null;
  operatorUrl: string;
}): Email {
  return {
    to: o.to,
    kind: 'lead_matched',
    leadId: o.leadId,
    subject: `${o.operatorName} has your dumpster request`,
    html: `
      <p>Hi ${escapeHtml(o.name)},</p>
      <p><a href="${escapeHtml(o.operatorUrl)}">${escapeHtml(o.operatorName)}</a> took your
      dumpster request and should contact you soon.${
        o.operatorPhone
          ? ` You can also call them at ${escapeHtml(formatPhone(o.operatorPhone))}.`
          : ''
      }</p>
      <p>Before you book, confirm the full price: delivery, rental days, included weight and
      overage fees.</p>
      <p>${BRAND.name}</p>`,
  };
}

export function noMatchEmail(o: {
  to: string;
  leadId: string;
  name: string;
  where: string;
  cityUrl: string;
}): Email {
  return {
    to: o.to,
    kind: 'lead_no_match',
    leadId: o.leadId,
    subject: 'No dumpster company has taken your request yet',
    html: `
      <p>Hi ${escapeHtml(o.name)},</p>
      <p>No local company picked up your dumpster request, so we’ve closed it and didn’t share
      your contact details with anyone.</p>
      <p>The quickest next step is to call one of the
      <a href="${escapeHtml(o.cityUrl)}">haulers listed in ${escapeHtml(o.where)}</a>. Phone numbers
      and typical prices are on that page.</p>
      <p>${BRAND.name}</p>`,
  };
}

export function adminLeadEmail(o: {
  to: string;
  leadId: string;
  where: string;
  outcome: string;
  details: LeadDetail[];
  contact: LeadContact;
}): Email {
  return {
    to: o.to,
    kind: 'lead_admin',
    leadId: o.leadId,
    subject: `New dumpster lead in ${o.where}: ${o.outcome}`,
    html: `<p>${escapeHtml(o.outcome)}</p>${contactList(o.contact)}${list(o.details)}`,
  };
}

export function adminSoldEmail(o: {
  to: string;
  leadId: string;
  where: string;
  operatorName: string;
  price: string;
}): Email {
  return {
    to: o.to,
    kind: 'lead_sold',
    leadId: o.leadId,
    subject: `Sold: ${o.where} lead for ${o.price}`,
    html: `<p>${escapeHtml(o.operatorName)} paid ${escapeHtml(o.price)} for the dumpster lead in
      ${escapeHtml(o.where)}.</p>`,
  };
}
