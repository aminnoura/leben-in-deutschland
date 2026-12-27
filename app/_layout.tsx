import { DarkTheme, DefaultTheme, Stack, Theme, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";
import { DevSettings, I18nManager, Platform, StyleSheet, View } from "react-native";
import { CopilotProvider } from "react-native-copilot";
import {
	useFonts,
	Inter_400Regular,
	Inter_500Medium,
	Inter_600SemiBold,
	Inter_700Bold,
	Inter_800ExtraBold,
} from "@expo-google-fonts/inter";

import { AnimatedSplash } from "@/components/brand/AnimatedSplash";
import { Onboarding } from "@/components/onboarding/Onboarding";
import { StudyProvider, useStudyStore } from "@/state/study";
import { Fonts, Palette } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";
import { resolveScheme, ThemePreference, ThemePreferenceContext } from "@/hooks/useTheme";
import { deviceLanguage, isRtl, translate as tr } from "@/i18n";

import { QuestionType, translateType } from "@/constants/Types";
import { AppContext, EXAM_DURATION_SEC, ExamMode, QuestionFilter } from "@/state/appContext";
import data from "@/assets/js/comprehensive";
import sx from "@/assets/js/sx";
import { germanStates } from "@/assets/js/helper";

SplashScreen.preventAutoHideAsync().catch(() => {});

const STORAGE_KEY_ANSWERS = "@user_answers";
const STORAGE_KEY_STATE = "@selected_state";
const STORAGE_KEY_TRANSLATE = "@selected_translate";
const STORAGE_KEY_THEME = "@theme_preference";
const STORAGE_KEY_RTL_RELOAD = "@rtl_reload";
const STORAGE_KEY_CATALOG = "@catalog_version";

// BAMF Gesamtfragenkatalog version the question data matches.
const CATALOG_VERSION = "2025-05-07";
// Questions whose answer order or correct answer changed in that update. Answers are saved by
// index, so earlier choices for these no longer point at the same option and are cleared once.
const CHANGED_IN_CATALOG_UPDATE = [
	57, 71, 72, 73, 93, 98, 100, 102, 151, 166, 170, 187, 216, 228, 232, 241, 243, 247, 266, 268, 269, 282, 284, 285,
	291, 305,
];

const navigationTheme = (scheme: "light" | "dark"): Theme => {
	const base = scheme === "dark" ? DarkTheme : DefaultTheme;
	const c = Palette[scheme];
	return {
		...base,
		colors: {
			...base.colors,
			primary: c.primary,
			background: c.background,
			card: c.surface,
			text: c.text,
			border: c.border,
		},
	};
};

export default function RootLayout() {
	const systemScheme = useColorScheme();
	const [themePreference, setThemePreference] = useState<ThemePreference>("system");
	const scheme = resolveScheme(systemScheme, themePreference);
	const colors = Palette[scheme];
	const [fontsLoaded, fontError] = useFonts({
		Inter_400Regular,
		Inter_500Medium,
		Inter_600SemiBold,
		Inter_700Bold,
		Inter_800ExtraBold,
	});
	const [splashDone, setSplashDone] = useState(false);
	const study = useStudyStore();
	const language = study.value.settings.appLanguage ?? deviceLanguage();

	// Persian and Arabic lay the app out right-to-left. Native needs a restart to flip the layout.
	useEffect(() => {
		if (!study.loaded) return;
		const rtl = isRtl(language);
		if (Platform.OS === "web") {
			document.documentElement.dir = rtl ? "rtl" : "ltr";
			document.documentElement.lang = language;
			return;
		}
		if (I18nManager.isRTL === rtl) {
			AsyncStorage.removeItem(STORAGE_KEY_RTL_RELOAD).catch(() => {});
			return;
		}
		I18nManager.allowRTL(rtl);
		I18nManager.forceRTL(rtl);
		// Restart once per language so a device that ignores the setting can't loop.
		AsyncStorage.getItem(STORAGE_KEY_RTL_RELOAD).then(async (attempted) => {
			if (attempted === language) return;
			await AsyncStorage.setItem(STORAGE_KEY_RTL_RELOAD, language);
			if (__DEV__) DevSettings.reload();
			else Updates.reloadAsync().catch(() => {});
		});
	}, [language, study.loaded]);
	const [filter, setFilter] = useState<QuestionFilter>("all");

	const [translate, setTranslate] = useState<translateType>(translateType.NO);
	const [hideRightAnswer, setHideRightAnswer] = useState<boolean>(false);
	const [userAnswers, setUserAnswers] = useState<number[]>([]);
	const [answersLoaded, setAnswersLoaded] = useState<boolean>(false);

	const [prefsLoaded, setPrefsLoaded] = useState<boolean>(false);
	const [questionIndex, setQuestionIndex] = useState<number>(0);
	const [state, setState] = useState<string>("sx");
	const [wholeData, setWholeData] = useState<QuestionType[]>(data);

	const [exam, setExam] = useState<ExamMode>({
		active: false,
		bundesland: "sx",
		questions: [],
		index: 0,
		answers: {},
		startedAt: null,
		durationSec: EXAM_DURATION_SEC,
	});

	useEffect(() => {
		const loadPrefs = async () => {
			try {
				const storedState = await AsyncStorage.getItem(STORAGE_KEY_STATE);
				const storedTranslate = await AsyncStorage.getItem(STORAGE_KEY_TRANSLATE);
				const storedTheme = await AsyncStorage.getItem(STORAGE_KEY_THEME);

				if (storedState) setState(storedState);

				if (storedTranslate) {
					const t = storedTranslate as translateType;
					if (Object.values(translateType).includes(t)) setTranslate(t);
				}

				if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
					setThemePreference(storedTheme);
				}
			} catch {
			} finally {
				setPrefsLoaded(true);
			}
		};

		loadPrefs();
	}, []);

	useEffect(() => {
		if (!prefsLoaded) return;
		AsyncStorage.setItem(STORAGE_KEY_STATE, String(state)).catch(() => {});
	}, [state, prefsLoaded]);

	useEffect(() => {
		if (!prefsLoaded) return;
		AsyncStorage.setItem(STORAGE_KEY_TRANSLATE, String(translate)).catch(() => {});
	}, [translate, prefsLoaded]);

	useEffect(() => {
		if (!prefsLoaded) return;
		AsyncStorage.setItem(STORAGE_KEY_THEME, themePreference).catch(() => {});
	}, [themePreference, prefsLoaded]);

	useEffect(() => {
		let stateData = sx;
		const selectedState = germanStates.find((item) => item.value === state);
		if (state && selectedState) stateData = selectedState.data;
		setWholeData([...data, ...stateData]);
	}, [state]);

	useEffect(() => {
		setExam((prev) => ({
			...prev,
			bundesland: state ?? prev.bundesland,
		}));
	}, [state]);

	useEffect(() => {
		const loadUserAnswers = async () => {
			try {
				const storedAnswers = await AsyncStorage.getItem(STORAGE_KEY_ANSWERS);
				const catalogVersion = await AsyncStorage.getItem(STORAGE_KEY_CATALOG);
				if (storedAnswers && storedAnswers.length > 0) {
					const answers: number[] = JSON.parse(storedAnswers);
					if (catalogVersion !== CATALOG_VERSION) {
						CHANGED_IN_CATALOG_UPDATE.forEach((id) => (answers[id] = -1));
						await AsyncStorage.setItem(STORAGE_KEY_ANSWERS, JSON.stringify(answers));
						await AsyncStorage.setItem(STORAGE_KEY_CATALOG, CATALOG_VERSION);
					}
					setUserAnswers(answers);
				} else {
					AsyncStorage.setItem(STORAGE_KEY_CATALOG, CATALOG_VERSION).catch(() => {});
					setUserAnswers(new Array(320).fill(-1));
				}
			} catch {
				setUserAnswers(new Array(320).fill(-1));
			} finally {
				setAnswersLoaded(true);
			}
		};
		loadUserAnswers();
	}, []);

	useEffect(() => {
		if (!answersLoaded) return;
		if (!userAnswers || !userAnswers.length) return;

		AsyncStorage.setItem(STORAGE_KEY_ANSWERS, JSON.stringify(userAnswers)).catch(() => {});
	}, [userAnswers, answersLoaded]);

	const ready =
		(fontsLoaded || !!fontError) &&
		prefsLoaded &&
		answersLoaded &&
		study.loaded &&
		!!userAnswers &&
		userAnswers.length > 0;

	return (
		<ThemePreferenceContext.Provider value={{ preference: themePreference, setPreference: setThemePreference }}>
			<View style={[styles.root, { backgroundColor: colors.background }]}>
				{ready && (
					<CopilotProvider
						overlay="svg"
						animated
						backdropColor="rgba(10, 14, 40, 0.75)"
						tooltipStyle={{ borderRadius: 16, paddingTop: 16 }}
						arrowColor="#FFFFFF"
						labels={{
							previous: tr(language, "tour.back"),
							next: tr(language, "tour.nextStep"),
							skip: tr(language, "tour.skip"),
							finish: tr(language, "tour.finish"),
						}}
					>
						<StudyProvider value={study.value}>
							<AppContext.Provider
								value={{
									userAnswers,
									setUserAnswers,
									questionIndex,
									setQuestionIndex,
									state,
									setState,
									hideRightAnswer,
									setHideRightAnswer,
									translate,
									setTranslate,
									wholeData,
									setWholeData,
									exam,
									setExam,
									filter,
									setFilter,
								}}
							>
								<ThemeProvider value={navigationTheme(scheme)}>
									{study.value.settings.onboarded ? (
										<Stack screenOptions={{ headerTitleStyle: { fontFamily: Fonts.semibold } }}>
											<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
											<Stack.Screen name="+not-found" />
										</Stack>
									) : (
										<Onboarding />
									)}
								</ThemeProvider>
							</AppContext.Provider>
						</StudyProvider>
					</CopilotProvider>
				)}
				{!splashDone && <AnimatedSplash ready={ready} tagline={tr(language, "splash.tagline")} onFinish={() => setSplashDone(true)} />}
				<StatusBar style={!splashDone || scheme === "dark" ? "light" : "dark"} />
			</View>
		</ThemePreferenceContext.Provider>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1 },
});

// Kept for existing imports from "@/state/appContext".
export { useAppContext } from "@/state/appContext";
export type { QuestionFilter } from "@/state/appContext";
