import { nearestClass } from '../classes/shared';

// The wizard's plan: the preview of the server plus the choices made so far.

// crypto.randomUUID exists only on https and localhost; schools also open the app by the address of a PC in the office.
export const uid = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const staysInSchool = (p) => ['promote', 'detain'].includes(p.action);

// Children who stay in the school but have no class in the new year yet.
export const withoutClass = (promotions, sections) => {
  const keys = new Set(sections.filter((s) => s.include).map((s) => s.key));
  return promotions.filter((p) => staysInSchool(p) && !keys.has(p.targetKey));
};

// `nextKey` and `stayKey` remember the class for "Move to next class" and "Stay in same class", after another choice.
export const fromPreview = (preview, form) => ({
  ...preview,
  ...form,
  promotions: preview.promotions.map((p) => ({ ...p, nextKey: p.targetKey, stayKey: `src-${p.fromSectionId}` })),
});

// The same for children without a class in a year that has its classes already (GET /academic-years/:id/unplaced).
export const fromUnplaced = ({ sections, promotions }) => ({
  sections: sections.map((s) => ({ ...s, include: true })),
  promotions: promotions.map((p) => ({ ...p, nextKey: p.forNextYear ? null : p.targetKey })),
});

export function decide(p, patch) {
  const next = { ...p, ...patch };
  if (patch.action === 'promote') next.targetKey = p.nextKey ?? null;
  if (patch.action === 'detain') next.targetKey = p.stayKey ?? null;
  if (patch.action && !staysInSchool(next)) next.targetKey = null;
  if (patch.action) next.reason = patch.action === 'leave' ? (p.reason ?? 'migrated') : null;
  return next;
}

// A class added by hand takes the subjects of the nearest class there is (`likeId`), and becomes the next class of the children
// who had none.
export function addClass(plan, section, grades) {
  const like = nearestClass(
    section.gradeId,
    plan.sections.filter((s) => s.sourceId),
    grades,
  );
  const gradeOf = new Map(plan.sections.map((s) => [s.key, grades.find((g) => g.id === s.gradeId)]));
  return {
    ...plan,
    sections: [...plan.sections, { ...section, sourceId: null, likeId: like?.sourceId ?? null }],
    promotions: plan.promotions.map((p) => {
      const grade = gradeOf.get(`src-${p.fromSectionId}`);
      if (p.nextKey || grade?.nextGradeId !== section.gradeId) return p;
      return { ...p, nextKey: section.key, ...(p.action === 'promote' && !p.targetKey && { targetKey: section.key }) };
    }),
  };
}

// Names two of the ticked classes share (a year cannot have the same class name twice).
export const sameNames = (sections) => {
  const names = sections.filter((s) => s.include).map((s) => s.name.trim());
  return new Set(names.filter((n, i) => names.indexOf(n) !== i));
};

// Somebody was admitted or left while the wizard was open: keeps every choice, adds the new children (and a class for them, if
// their next level has none yet), drops the others. Returns null when the list is unchanged.
export function withFreshChildren(plan, preview) {
  const chosen = new Map(plan.promotions.map((p) => [p.enrollmentId, p]));
  const promotions = fromPreview(preview, {}).promotions.map((p) => {
    const old = chosen.get(p.enrollmentId);
    return old && old.fromSectionId === p.fromSectionId ? old : p;
  });
  const unchanged = promotions.length === plan.promotions.length && promotions.every((p) => chosen.get(p.enrollmentId) === p);
  if (unchanged) return null;
  const added = preview.sections.filter((s) => !plan.sections.some((x) => x.key === s.key || x.gradeId === s.gradeId));
  return { ...plan, sections: [...plan.sections, ...added], promotions };
}
