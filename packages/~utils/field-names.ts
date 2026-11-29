/** Every key of `T` must appear, and extra keys are a type error. */
export const fieldNames = <T>(fields: { [K in keyof T]-?: true }): string[] => Object.keys(fields);
