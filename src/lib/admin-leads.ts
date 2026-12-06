import { and, desc, eq, gte, like, lte, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { LEAD_MODES, LEAD_STATUSES, type LeadStatus } from './constants';
import { getDb } from './db';
import { leads, operators } from './schema';

export type AdminLeadsFilters = {
  status?: string;
  mode?: string;
  operator?: string;
  q?: string;
  from?: string;
  to?: string;
};

export async function queryFilteredLeads(filters: AdminLeadsFilters) {
  const db = getDb();
  const requested = alias(operators, 'requested_op');
  const assigned = alias(operators, 'assigned_op');

  const conditions = [];
  if (filters.status && (LEAD_STATUSES as readonly string[]).includes(filters.status)) {
    conditions.push(eq(leads.status, filters.status as LeadStatus));
  }
  if (
    filters.mode &&
    (LEAD_MODES as readonly string[]).includes(filters.mode as (typeof LEAD_MODES)[number])
  ) {
    conditions.push(eq(leads.mode, filters.mode as (typeof LEAD_MODES)[number]));
  }
  if (filters.operator) {
    conditions.push(
      or(
        eq(leads.operatorId, filters.operator),
        eq(leads.requestedOperatorId, filters.operator),
      ),
    );
  }
  if (filters.q?.trim()) {
    const likeQ = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        like(leads.seekerName, likeQ),
        like(leads.seekerEmail, likeQ),
        like(leads.seekerPhone, likeQ),
        like(leads.addressOrZip, likeQ),
      ),
    );
  }
  if (filters.from) conditions.push(gte(leads.createdAt, `${filters.from}T00:00:00.000Z`));
  if (filters.to) conditions.push(lte(leads.createdAt, `${filters.to}T23:59:59.999Z`));

  const where = conditions.length ? and(...conditions) : undefined;
  const baseSelect = db
    .select({
      lead: leads,
      operatorName: assigned.name,
      operatorSlug: assigned.slug,
      complimentaryRemaining: assigned.complimentaryLeadsRemaining,
      claimStatus: assigned.claimStatus,
      requestedName: requested.name,
      requestedSlug: requested.slug,
    })
    .from(leads)
    .leftJoin(assigned, eq(leads.operatorId, assigned.id))
    .leftJoin(requested, eq(leads.requestedOperatorId, requested.id));

  return (where ? baseSelect.where(where) : baseSelect)
    .orderBy(desc(leads.createdAt))
    .limit(200);
}
