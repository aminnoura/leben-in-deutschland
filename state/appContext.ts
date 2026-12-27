import React, { createContext, useContext } from "react";
import { QuestionType, translateType } from "@/constants/Types";
import data from "@/assets/js/comprehensive";

export type ExamMode = {
	active: boolean;
	bundesland: string;
	questions: QuestionType[];
	index: number;
	answers: Record<number, number>;
	startedAt: number | null;
	durationSec: number;
};

export const EXAM_DURATION_SEC = 60 * 60;

export type QuestionFilter = "all" | "wa" | "ra" | "ua" | "bm" | "due";

export type AppContextType = {
	userAnswers: number[];
	setUserAnswers: React.Dispatch<React.SetStateAction<number[]>>;
	questionIndex: number;
	setQuestionIndex: React.Dispatch<React.SetStateAction<number>>;
	state: string;
	setState: React.Dispatch<React.SetStateAction<string>>;
	setHideRightAnswer: React.Dispatch<React.SetStateAction<boolean>>;
	hideRightAnswer: boolean;
	translate: translateType;
	setTranslate: React.Dispatch<React.SetStateAction<translateType>>;
	wholeData: QuestionType[];
	setWholeData: React.Dispatch<React.SetStateAction<QuestionType[]>>;
	exam: ExamMode;
	setExam: React.Dispatch<React.SetStateAction<ExamMode>>;
	filter: QuestionFilter;
	setFilter: React.Dispatch<React.SetStateAction<QuestionFilter>>;
};

const initialState: AppContextType = {
	userAnswers: [],
	setUserAnswers: () => {},
	questionIndex: 0,
	setQuestionIndex: () => {},
	state: "sx",
	setState: () => {},
	setHideRightAnswer: () => {},
	hideRightAnswer: false,
	translate: translateType.NO,
	setTranslate: () => {},
	wholeData: data,
	setWholeData: () => {},
	exam: {
		active: false,
		bundesland: "sx",
		questions: [],
		index: 0,
		answers: {},
		startedAt: null,
		durationSec: EXAM_DURATION_SEC,
	},
	setExam: () => {},
	filter: "all",
	setFilter: () => {},
};

// Lives outside app/_layout.tsx so components rendered by the layout can use it without an import cycle.
export const AppContext = createContext<AppContextType>(initialState);

export const useAppContext = () => useContext(AppContext);
