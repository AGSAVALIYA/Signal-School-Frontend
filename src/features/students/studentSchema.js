import dayjs from 'dayjs';
import { z } from 'zod';
import { typedNumber } from '../../shared/utils/number';
import i18n from '../../i18n';
import { namesToSend } from '../../shared/utils/otherNames';
import { isAadhaar, masked } from './aadhaar';

// The student form's fields, their rules, and the translation between form and API.
export const RELATIONS = ['father', 'mother', 'grandfather', 'grandmother', 'uncle', 'aunt', 'sibling', 'other']; // as in the API
const text = z.string().nullish();
const phone = z
  .string()
  .trim()
  .regex(/^(?!1\d{9}$)\+?[\d\s-]{8,16}$/, 'PHONE') // no Indian number begins with 1
  .or(z.literal(''))
  .nullish();
const whole = (min, max) => z.preprocess(typedNumber, z.number('INVALID').int('INVALID').min(min, 'INVALID').max(max, 'INVALID').nullish());
// The same limits as on the server, said while the form is still open.
const shift = (days) => dayjs().add(days, 'day').format('YYYY-MM-DD');
const dates = (v, ctx) => {
  const wrong = (field, message) => ctx.addIssue({ code: 'custom', path: [field], message });
  const dob = v.dobUnknown ? '' : v.dob;
  if (dob > shift(0)) wrong('dob', 'DATE_IN_FUTURE');
  else if (dob && dob < shift(-30 * 365.25)) wrong('dob', 'INVALID');
  if (v.admissionDate && (v.admissionDate > shift(366) || (dob && v.admissionDate < dob))) wrong('admissionDate', 'INVALID');
};
const base = z.object({
  name: z.string().trim().min(1, 'REQUIRED').max(150, 'TOO_BIG'),
  classSectionId: z.number({ error: 'REQUIRED' }),
  nameTranslations: z.record(z.string(), z.string().max(150, 'TOO_BIG').nullish()),
  gender: text,
  dob: text,
  dobUnknown: z.boolean(),
  approxAge: whole(1, 30),
  guardianName: text,
  guardianRelation: text,
  guardianPhone: phone,
  guardianPhone2: phone,
  fatherName: text,
  motherName: text,
  address: z.string().max(500, 'TOO_BIG').nullish(),
  bloodGroup: z.string().trim().max(5, 'TOO_BIG').nullish(),
  aadhaar: text,
  grNumber: z.string().trim().max(30, 'TOO_BIG').nullish(),
  rollNumber: whole(1, 999),
  admissionDate: text,
  consentPhoto: z.boolean(),
});

// A child who left has no class this year: nothing to choose then (re-admission gives one).
// A saved Aadhaar number stands in the form as XXXX XXXX 2346: that is no mistake as long as nobody changes it.
export const schemaFor = (hasClass, student) =>
  (hasClass ? base : base.extend({ classSectionId: z.number().nullish() }))
    .extend({ aadhaar: z.string().refine((v) => !v.trim() || v === masked(student?.aadhaarLast4) || isAadhaar(v), 'AADHAAR') })
    .superRefine((v, ctx) => {
      dates(v, ctx);
      // Given once, a child keeps a register number: it can be changed, not taken away.
      if (student?.grNumber && !v.grNumber?.trim()) ctx.addIssue({ code: 'custom', path: ['grNumber'], message: 'REQUIRED' });
    });

// Fields under "More details": the section opens by itself when one of them has a problem.
export const MORE_FIELDS = [
  'nameTranslations',
  'guardianPhone2',
  'fatherName',
  'motherName',
  'address',
  'rollNumber',
  'grNumber',
  'admissionDate',
  'bloodGroup',
  'aadhaar',
  'consentPhoto',
];

const thisYear = () => new Date().getFullYear();

export const toForm = (s, sectionId) => ({
  name: s?.name ?? '',
  classSectionId: s?.enrollment?.classSectionId ?? sectionId ?? null,
  nameTranslations: { mr: '', hi: '', gu: '', en: '', ...s?.nameTranslations },
  gender: s?.gender ?? '',
  dob: s?.dob ?? '',
  dobUnknown: Boolean(s && !s.dob && s.estimatedBirthYear),
  approxAge: s?.estimatedBirthYear ? thisYear() - s.estimatedBirthYear : null,
  guardianName: s?.guardianName ?? '',
  guardianRelation: s?.guardianRelation ?? '',
  guardianPhone: s?.guardianPhone ?? '',
  guardianPhone2: s?.guardianPhone2 ?? '',
  fatherName: s?.fatherName ?? '',
  motherName: s?.motherName ?? '',
  address: s?.address ?? '',
  bloodGroup: s?.bloodGroup ?? '',
  aadhaar: masked(s?.aadhaarLast4),
  grNumber: s?.grNumber ?? '',
  rollNumber: s?.enrollment?.rollNumber ?? null,
  admissionDate: s?.admissionDate ?? '',
  consentPhoto: s?.consentPhoto ?? false,
});

export function toBody({ dobUnknown, approxAge, ...values }, student) {
  const body = {
    ...values,
    nameTranslations: namesToSend(values.name, values.nameTranslations, i18n.language),
    dob: dobUnknown ? null : values.dob,
    dobIsApproximate: dobUnknown,
    estimatedBirthYear: dobUnknown && approxAge ? thisYear() - approxAge : null,
  };
  if (body.aadhaar === masked(student?.aadhaarLast4)) delete body.aadhaar;
  // The register number of a saved child can be changed, not removed.
  if (student && !body.grNumber) delete body.grNumber;
  if (student && !student.enrollment) ['classSectionId', 'rollNumber'].forEach((k) => delete body[k]);
  return Object.fromEntries(Object.entries(body).map(([k, v]) => [k, v === '' ? null : v]));
}

// Server field names that the form shows under another name.
export const formErrors = (err) => {
  const { estimatedBirthYear, ...fields } = err?.fields || {};
  return { ...err, fields: { ...fields, ...(estimatedBirthYear && { approxAge: estimatedBirthYear }) } };
};
