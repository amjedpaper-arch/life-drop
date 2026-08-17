import { computed, ref, watch } from 'vue'

const STORAGE_KEY = 'life-drop-language'
const FALLBACK_LANGUAGE = 'ar'
const SUPPORTED_LANGUAGES = new Set(['ar'])

function readStoredLanguage() {
  if (typeof window === 'undefined') return FALLBACK_LANGUAGE

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return SUPPORTED_LANGUAGES.has(stored) ? stored : FALLBACK_LANGUAGE
  } catch {
    return FALLBACK_LANGUAGE
  }
}

const language = ref(readStoredLanguage())
const isArabic = computed(() => language.value === 'ar')
const direction = computed(() => 'rtl')

function applyDocumentLanguage(nextLanguage) {
  if (typeof document === 'undefined') return

  document.documentElement.setAttribute('lang', 'ar')
  document.documentElement.setAttribute('dir', 'rtl')
  document.body?.classList.toggle('is-arabic', true)
}

function setLanguage(_) {
  language.value = FALLBACK_LANGUAGE
}

watch(
  language,
  (nextLanguage) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, nextLanguage)
      } catch {}
    }

    applyDocumentLanguage(nextLanguage)
  },
  { immediate: true }
)

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && SUPPORTED_LANGUAGES.has(event.newValue)) {
      language.value = event.newValue
    }
  })
}

export function useLanguage() {
  return {
    language,
    isArabic,
    direction,
    setLanguage
  }
}
