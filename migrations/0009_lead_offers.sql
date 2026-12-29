-- Pay-by-link leads: a quote request is offered to nearby operators with the contact details
-- hidden. Each operator gets a private link; the first to pay gets the lead exclusively.
CREATE TABLE `lead_offers` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`operator_id` text NOT NULL,
	`token` text NOT NULL,
	`recipient` text NOT NULL,
	`price_cents` integer NOT NULL,
	`round` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'sent' NOT NULL CHECK (`status` IN ('sent', 'paid', 'lost', 'refunded')),
	`stripe_session_id` text,
	`stripe_payment_intent_id` text,
	`sent_at` text NOT NULL,
	`paid_at` text,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`operator_id`) REFERENCES `operators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lead_offers_token_idx` ON `lead_offers` (`token`);
--> statement-breakpoint
CREATE UNIQUE INDEX `lead_offers_lead_operator_idx` ON `lead_offers` (`lead_id`, `operator_id`);
--> statement-breakpoint
CREATE INDEX `lead_offers_recipient_idx` ON `lead_offers` (`recipient`, `sent_at`);
--> statement-breakpoint
-- When the visitor agreed that one company may pay for the request. Leads without it (everything
-- captured before this form) are never offered for sale.
ALTER TABLE `leads` ADD `consent_at` text;
--> statement-breakpoint
ALTER TABLE `leads` ADD `offer_rounds` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `leads` ADD `last_offered_at` text;
