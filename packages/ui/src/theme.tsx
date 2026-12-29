import AsyncStorage from '@react-native-async-storage/async-storage'
import { dark, light, sunlight, translate, type Colors, type Lang, type Word } from '@cleenfleet/shared'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

interface Prefs { lang: Lang; setLang: (l: Lang) => void; isDark: boolean; setDark: (d: boolean) => void; c: Colors; t: (w: Word) => string; /** Text written where it is used: English, Sinhala, Tamil. */ x: (en: string, si: string, ta: string) => string; sun: boolean; setSun: (v: boolean) => void }
const Ctx = createContext<Prefs>(null as unknown as Prefs)
/** Colours, language and theme for the current person. */
export const useApp = () => useContext(Ctx)

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en'), [isDark, setDark] = useState(false), [sun, setSun] = useState(false), [ready, setReady] = useState(false)
  useEffect(() => {
    AsyncStorage.multiGet(['cf.lang', 'cf.dark', 'cf.sun']).then(([l, d, b]) => { setSun(b[1] === '1'); if (l[1]) setLang(l[1] as Lang); setDark(d[1] === '1') }).finally(() => setReady(true))
  }, [])
  const v = useMemo<Prefs>(() => ({
    lang, isDark, sun, c: sun ? sunlight : isDark ? dark : light, t: (w) => translate(lang, w), x: (en, si, ta) => (lang === 'en' ? en : lang === 'si' ? si : ta),
    setLang: (l) => { setLang(l); AsyncStorage.setItem('cf.lang', l) }, setDark: (d) => { setDark(d); AsyncStorage.setItem('cf.dark', d ? '1' : '0') }, setSun: (d) => { setSun(d); AsyncStorage.setItem('cf.sun', d ? '1' : '0') },
  }), [lang, isDark, sun])
  return ready ? <Ctx.Provider value={v}>{children}</Ctx.Provider> : null
}
