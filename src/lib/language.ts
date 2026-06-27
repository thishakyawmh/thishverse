export const SUPPORTED_LANGUAGES = ["en", "si"] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

export const LANGUAGE_CONFIG: Record<Language, {
    name: string
    flag: string
    label: string
    description: string
}> = {
    en: {
        name: "English",
        flag: "🌍",
        label: "Global Edition",
        description: "Read in English",
    },
    si: {
        name: "Sri Lankan",
        flag: "🇱🇰",
        label: "Sri Lankan Edition",
        description: "සිංහලෙන් කියවන්න",
    },
}

export function isValidLanguage(lang: string): lang is Language {
    return SUPPORTED_LANGUAGES.includes(lang as Language)
}

export function getLanguageConfig(lang: string) {
    if (isValidLanguage(lang)) {
        return LANGUAGE_CONFIG[lang]
    }
    return LANGUAGE_CONFIG.en
}
