import ar from "@/i18n/ar";
import de from "@/i18n/de";
import en from "@/i18n/en";
import fa from "@/i18n/fa";
import ru from "@/i18n/ru";
import tr from "@/i18n/tr";
import uk from "@/i18n/uk";

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

describe.each(Object.entries({ ar, de, fa, ru, tr, uk }))("%s", (_, dictionary) => {
	const texts = dictionary as Record<string, string>;

	test("translates every text", () => {
		expect(Object.keys(en).filter((key) => !texts[key]?.trim())).toEqual([]);
	});

	test("uses the same placeholders as English", () => {
		const different = Object.entries(en).filter(
			([key, text]) => texts[key] && String(placeholders(texts[key])) !== String(placeholders(text)),
		);
		expect(different.map(([key]) => key)).toEqual([]);
	});
});
