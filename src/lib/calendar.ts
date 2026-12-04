import { MARKETS } from '../data/markets';
import { addDays } from './dates';
import type { MilestoneEntry } from './filters';

function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, '');
}

/**
 * Generates an RFC 5545 compliant iCalendar (.ics) feed of all-day events
 * for regulatory milestones so teams can import deadlines into Outlook,
 * Google Calendar, or Apple Calendar.
 */
export function milestonesToICS(
  entries: MilestoneEntry[],
  opts: { calendarName?: string; generatedDate?: string } = {},
): string {
  const calName = opts.calendarName ?? 'AI Regulatory Deadlines';
  const stamp = `${compactDate(opts.generatedDate ?? '2026-11-06')}T000000Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LCD Compliance//Global AI Regulatory Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICS(calName)}`,
  ];

  entries.forEach((m, idx) => {
    const d = m.development;
    const market = MARKETS[d.market].shortName;
    const start = compactDate(m.date);
    const end = compactDate(addDays(m.date, 1));
    const slug = m.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || String(idx);
    const uid = `${d.id}-${start}-${slug}@ai-reg-tracker.local`;
    const summary = `[${market}] ${m.label}${m.confirmed ? '' : ' (Indicative)'}`;
    const description = [
      `Development: ${d.title}`,
      `Regulator: ${d.regulator}`,
      `Confidence: ${m.confirmed ? 'Confirmed milestone date' : 'Indicative / expected timeframe'}`,
      `Latest update: ${d.latestUpdate}`,
      `Primary source: ${d.sourceUrl}`,
    ].join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeICS(summary)}`,
      `DESCRIPTION:${escapeICS(description)}`,
      `URL:${d.sourceUrl}`,
      `STATUS:${m.confirmed ? 'CONFIRMED' : 'TENTATIVE'}`,
      'END:VEVENT',
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
