/** The list must contain every member of the union, and nothing else. */
export const valuesOf =
	<Union>() =>
	<const Values extends readonly Union[]>(
		values: [Union] extends [Values[number]] ? Values : never,
	): Values =>
		values;
