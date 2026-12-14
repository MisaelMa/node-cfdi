import { FORBIDDEN_WORD, RFC_REGEXP, RFC_TYPE_FOR_LENGTH, SPECIAL_CASES } from "./common/constants";
import { checkDigit } from "./utils/checkDigit";

export const getType = (rfc: string) => SPECIAL_CASES[rfc] || RFC_TYPE_FOR_LENGTH[rfc.length];
export const hasForbiddenWords = (rfc: string) => {
  const prefix = (rfc || '').slice(0, 4);
  return FORBIDDEN_WORD.includes(prefix);
};
const parseInput = (input: string) => {
  return String(input)
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-ZÑ\x26]/g, '');
};

const validateDate = (rfc: string) => {
  const dateStr = rfc.slice(0, -3).slice(-6);
  const year = 2000 + Number(dateStr.slice(0, 2));
  const month = Number(dateStr.slice(2, 4));
  const day = Number(dateStr.slice(4, 6));
  // new Date('2023-02-30') no es NaN (se recorre al 2 de marzo), asi que se
  // comprueba que el dia y el mes no se hayan recorrido.
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const validateVerificationDigit = (rfc: string) => {
  const digit = rfc.slice(-1);
  const expected = checkDigit(rfc);
  return expected === digit;
};
export const validate = (input: string) => {
  const curp = parseInput(input)
  const result = {
    isValid: false,
    type: "",
    rfc: curp || ''
  };
  const hasValidFormat = RFC_REGEXP.test(curp);
  if (hasValidFormat && validateDate(curp) && validateVerificationDigit(curp) && !hasForbiddenWords(curp)) {
    result.isValid = true
    result.type = getType(curp)
  }
  return result
}
