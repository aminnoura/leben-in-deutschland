import general from "@/assets/js/comprehensive";
import { germanStates } from "@/assets/js/helper";
import { imageMapper } from "@/assets/images/app/imagesMapper";
import type { QuestionType } from "@/constants/Types";

const LANGUAGES = ["main", "en", "pe", "ru", "uk", "ar", "tr"] as const;

const missingText = (text: Record<string, string>) => LANGUAGES.filter((l) => !text[l]?.trim());

/** Everything wrong with a list of questions, as readable lines. */
function problems(questions: QuestionType[], imageKey: (image: string) => string) {
	const found: string[] = [];
	for (const q of questions) {
		const correct = q.answers.filter((a) => a.key === 1).length;
		if (q.answers.length !== 4) found.push(`${q.id}: ${q.answers.length} answers`);
		if (correct !== 1) found.push(`${q.id}: ${correct} correct answers`);
		if (missingText(q.question).length) found.push(`${q.id}: question lacks ${missingText(q.question)}`);
		q.answers.forEach((a, i) => {
			if (missingText(a.content).length) found.push(`${q.id}: answer ${i + 1} lacks ${missingText(a.content)}`);
		});
		if (q.image && !imageMapper[imageKey(q.image)]) found.push(`${q.id}: no image ${q.image}`);
	}
	return found;
}

const idsFrom = (start: number, count: number) => Array.from({ length: count }, (_, i) => start + i);

test("there are 300 complete general questions, numbered 1 to 300", () => {
	expect(general.map((q) => q.id)).toEqual(idsFrom(1, 300));
	expect(problems(general as QuestionType[], (image) => image)).toEqual([]);
});

test("there are 16 federal states", () => {
	expect(new Set(germanStates.map((s) => s.value)).size).toBe(16);
});

test.each(germanStates.map((s) => [s.label, s] as const))("%s has 10 complete questions", (_, state) => {
	expect(state.data.map((q) => q.id)).toEqual(idsFrom(301, 10));
	expect(problems(state.data as QuestionType[], (image) => `${state.value}${image}`)).toEqual([]);
});
