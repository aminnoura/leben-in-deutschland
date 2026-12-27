export function validateNumericInput(input: string) {
	return /^\d+$/.test(input);
}