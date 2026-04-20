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
        description: "Technology stories, tutorials & insights for the global community",
    },
    si: {
        name: "Sri Lankan",
        flag: "🇱🇰",
        label: "Sri Lankan Edition",
        description: "Tech tutorials, local industry updates & guides for the Sri Lankan community",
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
