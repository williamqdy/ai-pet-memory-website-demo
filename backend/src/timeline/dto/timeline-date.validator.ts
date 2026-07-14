import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

const timelineDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export const isRealDateValue = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const match = timelineDatePattern.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const IsTimelineDate =
  (validationOptions?: ValidationOptions) =>
  (object: object, propertyName: string) => {
    registerDecorator({
      name: 'isTimelineDate',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate: isRealDateValue,
        defaultMessage: (arguments_: ValidationArguments) =>
          `${arguments_.property} must be a real date in YYYY-MM-DD format`,
      },
    });
  };
