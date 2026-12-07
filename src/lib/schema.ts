import { relations, sql } from 'drizzle-orm';
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const cities = sqliteTable(
  'cities',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    state: text('state').notNull(),
    slug: text('slug').notNull(),
    stateSlug: text('state_slug').notNull(),
    lat: real('lat').notNull(),
    lng: real('lng').notNull(),
    localPermitSummary: text('local_permit_summary'),
    typicalPricingNotes: text('typical_pricing_notes'),
    specialRules: text('special_rules'),
    isPriority: integer('is_priority', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('cities_state_slug_idx').on(t.state, t.slug),
    index('cities_priority_idx').on(t.isPriority),
  ],
);

export const operators = sqliteTable(
  'operators',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    phone: text('phone'),
    email: text('email'),
    website: text('website'),
    description: text('description'),
    hqCity: text('hq_city'),
    hqState: text('hq_state'),
    hqLat: real('hq_lat'),
    hqLng: real('hq_lng'),
    pricingMin: real('pricing_min'),
    pricingMax: real('pricing_max'),
    pricingNotes: text('pricing_notes'),
    includedTonnage: real('included_tonnage'),
    overageRate: real('overage_rate'),
    drivewaySuitable: integer('driveway_suitable', { mode: 'boolean' }).default(false),
    drivewayNotes: text('driveway_notes'),
    sameDayCapable: integer('same_day_capable', { mode: 'boolean' }).default(false),
    isBroker: integer('is_broker', { mode: 'boolean' }).notNull().default(false),
    verificationStatus: text('verification_status', {
      enum: ['pending', 'verified', 'rejected'],
    })
      .notNull()
      .default('pending'),
    lastVerifiedAt: text('last_verified_at'),
    verifiedBy: text('verified_by'),
    verificationNotes: text('verification_notes'),
    insuranceVerified: integer('insurance_verified', { mode: 'boolean' }).default(false),
    licenseNotes: text('license_notes'),
    qualityScore: real('quality_score').default(50),
    isPublished: integer('is_published', { mode: 'boolean' }).notNull().default(false),
    isDemo: integer('is_demo', { mode: 'boolean' }).notNull().default(false),
    orgId: text('org_id'),
    claimStatus: text('claim_status', {
      enum: ['unclaimed', 'pending', 'approved', 'rejected'],
    })
      .notNull()
      .default('unclaimed'),
    claimRequestedAt: text('claim_requested_at'),
    claimRequestedByUserId: text('claim_requested_by_user_id'),
    claimMessage: text('claim_message'),
    /** Verified email of the claimant; becomes leadNotifyEmail on approval. */
    claimRequestedByEmail: text('claim_requested_by_email'),
    /** Where lead emails go; falls back to the public listing email (see operatorNotifyEmail). */
    leadNotifyEmail: text('lead_notify_email'),
    stripeCustomerId: text('stripe_customer_id'),
    complimentaryLeadsRemaining: integer('complimentary_leads_remaining')
      .notNull()
      .default(1),
    /** Operator asked to stop lead-offer emails (signed unsubscribe link). */
    leadEmailsOptOut: integer('lead_emails_opt_out', { mode: 'boolean' }).notNull().default(false),
    /** Auto-buy: charge the saved card off-session when a lead is offered. */
    autoUnlockEnabled: integer('auto_unlock_enabled', { mode: 'boolean' }).notNull().default(false),
    autoUnlockWeeklyCap: integer('auto_unlock_weekly_cap').notNull().default(10),
    stripePaymentMethodId: text('stripe_payment_method_id'),
    /** e.g. "Visa •••• 4242" for the portal. */
    stripePaymentMethodLabel: text('stripe_payment_method_label'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [
    uniqueIndex('operators_slug_idx').on(t.slug),
    uniqueIndex('operators_org_idx').on(t.orgId),
    index('operators_status_idx').on(t.verificationStatus),
    index('operators_published_idx').on(t.isPublished),
    index('operators_broker_idx').on(t.isBroker),
    index('operators_claim_status_idx').on(t.claimStatus),
  ],
);

export const operatorSizes = sqliteTable(
  'operator_sizes',
  {
    id: text('id').primaryKey(),
    operatorId: text('operator_id')
      .notNull()
      .references(() => operators.id, { onDelete: 'cascade' }),
    yards: integer('yards').notNull(),
  },
  (t) => [
    uniqueIndex('operator_sizes_unique').on(t.operatorId, t.yards),
    index('operator_sizes_yards_idx').on(t.yards),
  ],
);

export const operatorMaterials = sqliteTable(
  'operator_materials',
  {
    id: text('id').primaryKey(),
    operatorId: text('operator_id')
      .notNull()
      .references(() => operators.id, { onDelete: 'cascade' }),
    material: text('material').notNull(),
  },
  (t) => [
    uniqueIndex('operator_materials_unique').on(t.operatorId, t.material),
    index('operator_materials_material_idx').on(t.material),
  ],
);

export const operatorServiceAreas = sqliteTable(
  'operator_service_areas',
  {
    id: text('id').primaryKey(),
    operatorId: text('operator_id')
      .notNull()
      .references(() => operators.id, { onDelete: 'cascade' }),
    cityId: text('city_id').references(() => cities.id, { onDelete: 'cascade' }),
    zip: text('zip'),
  },
  (t) => [
    index('osa_operator_idx').on(t.operatorId),
    index('osa_city_idx').on(t.cityId),
    index('osa_zip_idx').on(t.zip),
  ],
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    type: text('type').notNull(),
    path: text('path'),
    queryJson: text('query_json'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index('events_type_idx').on(t.type)],
);

export const adminAudit = sqliteTable('admin_audit', {
  id: text('id').primaryKey(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  actor: text('actor'),
  notes: text('notes'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const citiesRelations = relations(cities, ({ many }) => ({
  serviceAreas: many(operatorServiceAreas),
}));

export const operatorsRelations = relations(operators, ({ many }) => ({
  sizes: many(operatorSizes),
  materials: many(operatorMaterials),
  serviceAreas: many(operatorServiceAreas),
}));

export const operatorSizesRelations = relations(operatorSizes, ({ one }) => ({
  operator: one(operators, {
    fields: [operatorSizes.operatorId],
    references: [operators.id],
  }),
}));

export const operatorMaterialsRelations = relations(operatorMaterials, ({ one }) => ({
  operator: one(operators, {
    fields: [operatorMaterials.operatorId],
    references: [operators.id],
  }),
}));

export const operatorServiceAreasRelations = relations(operatorServiceAreas, ({ one }) => ({
  operator: one(operators, {
    fields: [operatorServiceAreas.operatorId],
    references: [operators.id],
  }),
  city: one(cities, {
    fields: [operatorServiceAreas.cityId],
    references: [cities.id],
  }),
}));

export type City = typeof cities.$inferSelect;
export type Operator = typeof operators.$inferSelect;
export type NewOperator = typeof operators.$inferInsert;
export type NewCity = typeof cities.$inferInsert;


