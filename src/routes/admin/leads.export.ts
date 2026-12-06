import { createFileRoute } from '@tanstack/react-router';
import { verifyAdminOrThrow } from '../../lib/access';
import { queryFilteredLeads } from '../../lib/admin-leads';
import { csvEscape } from '../../lib/leads';

export const Route = createFileRoute('/admin/leads/export')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        await verifyAdminOrThrow(request);

        const params = new URL(request.url).searchParams;
        const rows = await queryFilteredLeads({
          status: params.get('status') || undefined,
          mode: params.get('mode') || undefined,
          operator: params.get('operator') || undefined,
          q: params.get('q') || undefined,
          from: params.get('from') || undefined,
          to: params.get('to') || undefined,
        });

        const header = [
          'id',
          'createdAt',
          'status',
          'mode',
          'seekerName',
          'seekerEmail',
          'seekerPhone',
          'preferredContact',
          'addressOrZip',
          'projectSize',
          'material',
          'timeline',
          'budgetRange',
          'howFound',
          'notes',
          'assignedOperator',
          'requestedOperator',
          'sourcePath',
          'utmSource',
          'utmMedium',
          'utmCampaign',
          'groupId',
          'unlockMethod',
          'priceCents',
        ];

        const lines = [
          header.join(','),
          ...rows.map(({ lead, operatorName, requestedName }) =>
            [
              lead.id,
              lead.createdAt,
              lead.status,
              lead.mode,
              lead.seekerName,
              lead.seekerEmail,
              lead.seekerPhone,
              lead.preferredContact,
              lead.addressOrZip,
              lead.projectSize,
              lead.material,
              lead.timeline,
              lead.budgetRange,
              lead.howFound,
              lead.notes,
              operatorName,
              requestedName,
              lead.sourcePath,
              lead.utmSource,
              lead.utmMedium,
              lead.utmCampaign,
              lead.groupId,
              lead.unlockMethod,
              lead.priceCents,
            ]
              .map(csvEscape)
              .join(','),
          ),
        ];

        return new Response(lines.join('\n'), {
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="leads.csv"',
          },
        });
      },
    },
  },
});
