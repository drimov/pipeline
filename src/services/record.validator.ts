import { Schema } from "effect";

const isFilled = Schema.isNonEmpty({ message: "Champ obligatoire" }).abort();

const Name = Schema.Trim.check(
  isFilled,
  Schema.isMinLength(3, { message: "3 caractères minimum" }),
);

// The WHATWG HTML rule browsers apply to type="email", requiring at least one dot in the domain.
const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const Email = Schema.Trim.check(
  isFilled,
  Schema.isPattern(emailPattern, { message: "Adresse email invalide" }),
);

const invalidPhone = { message: "Numéro de téléphone invalide" };

const Phone = Schema.Trim.check(
  isFilled,
  Schema.isPattern(/^\+?[\d .-]+$/, invalidPhone).abort(),
  Schema.isBetweenLength(6, 20, invalidPhone),
);

export const RecordInput = Schema.Struct({
  firstName: Name,
  lastName: Name,
  email: Email,
  phone: Phone,
  company: Schema.optional(Schema.Trim),
});

export type RecordInput = typeof RecordInput.Type;

export const recordInputValidator = Schema.toStandardSchemaV1(RecordInput, {
  parseOptions: { errors: "all" },
});

export const decodeRecordInput = Schema.decodeUnknownSync(RecordInput);
