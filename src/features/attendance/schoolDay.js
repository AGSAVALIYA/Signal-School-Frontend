import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { useGet } from '../../api/hooks';
import { session } from '../../api/session';
import useOnline from '../../shared/hooks/useOnline';
import useToday from '../../shared/hooks/useToday';
import { findQueued, useQueue } from './offlineQueue';

// A class whose attendance is missing today. One without children has none to take.
export const isWaiting = (s) => !s.submittedAt && s.strength > 0;
export const isTaken = (s) => Boolean(s.submittedAt);

const NOT_TAKEN = { submittedAt: null, present: null, absent: null, leave: null };
const count = (rows, ...statuses) => rows.filter((r) => statuses.includes(r.status)).length;

// GET /today or /attendance/today as it is on this phone: without internet the copy may be from yesterday, whose numbers are
// not today's; and a sheet that waits here for internet is taken, whatever the server knows.
export function onThisPhone(data, { today, online, queued }) {
  const old = !online && data.date < today;
  return {
    ...data,
    ...(old && { date: today, holiday: null, absentees: data.absentees && [] }),
    sections: data.sections.map((s) => {
      const section = old ? { ...s, ...NOT_TAKEN } : s;
      const sheet = findQueued(queued, { sectionId: s.id, date: old ? today : data.date });
      if (!sheet) return section;
      return {
        ...section,
        submittedAt: sheet.clientMarkedAt,
        present: count(sheet.rows, 'P', 'LATE'),
        absent: count(sheet.rows, 'A'),
        leave: count(sheet.rows, 'L'),
        onPhone: true,
      };
    }),
  };
}

export function useSchoolDay(url) {
  const q = useGet(url);
  const today = useToday();
  const online = useOnline();
  const { items } = useQueue();
  return { ...q, data: q.data?.data.sections ? { ...q.data, data: onThisPhone(q.data.data, { today, online, queued: items }) } : q.data };
}

// The sheets of a teacher's own classes are fetched while there is internet, so that attendance can be taken without it
// even when nobody opened the sheet before.
const AHEAD = 3;
export function useSheetsAhead(data) {
  const qc = useQueryClient();
  const online = useOnline();
  const own = data?.sections.filter((s) => s.isClassTeacher) ?? [];
  const wanted = online && data ? (own.length ? own : data.sections).slice(0, AHEAD).map((s) => `/attendance/sections/${s.id}/${data.date}`) : [];
  const list = wanted.join(' ');
  useEffect(() => {
    if (!list) return undefined;
    // After the screen itself has everything it needs.
    const timer = setTimeout(() => {
      const { schoolId, yearId } = session.get();
      list
        .split(' ')
        .forEach((url) => qc.prefetchQuery({ queryKey: [url, null, schoolId ?? null, yearId ?? null], queryFn: () => api.get(url), retry: false }));
    }, 1500);
    return () => clearTimeout(timer);
  }, [list, qc]);
}

// No internet and today's sheet was never opened on this phone: the children of the last sheet that was (the service worker
// keeps them for a week, and nobody else's, see vite.config.js).
export async function lastSheet(sectionId, date) {
  if (typeof caches === 'undefined') return null;
  const { userId, schoolId, yearId } = session.get();
  const mine = [userId, schoolId || '', yearId || ''].join('.');
  const cache = await caches.open('api-read');
  const found = (await cache.keys())
    .map((request) => ({ request, url: new URL(request.url) }))
    .map((x) => ({ ...x, day: x.url.pathname.match(new RegExp(`/attendance/sections/${Number(sectionId)}/([\\d-]{10})$`))?.[1] }))
    .filter((x) => x.day && x.day < date && x.url.searchParams.get('_for') === mine)
    .sort((a, b) => (a.day < b.day ? 1 : -1))[0];
  const old = found && (await (await cache.match(found.request)).json()).data;
  if (!old?.rows.length || ['OTHER_CLASS', 'VIEW_ONLY'].includes(old.lockReason)) return null;
  const rows = old.rows.map((r) => ({ ...r, status: null, remark: null, thumbUrl: null }));
  return { data: { section: old.section, date, holiday: null, session: null, editable: true, lockReason: null, rows, from: found.day } };
}
