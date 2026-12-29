'use client'

import { Globe } from 'lucide-react'
import { useLanguage } from '@/lib/translations'

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage()
  const nextLanguage = language === 'en' ? 'bm' : 'en'

  return (
    <button
      type="button"
      onClick={() => setLanguage(nextLanguage)}
      className="inline-flex h-8 items-center gap-1 rounded-lg border border-transparent px-2 text-xs font-semibold text-muted transition-colors hover:border-line hover:bg-slate-100 hover:text-ink cursor-pointer whitespace-nowrap"
      aria-label={language === 'en' ? 'Switch language to Bahasa Melayu' : 'Tukar bahasa ke English'}
      title={language === 'en' ? 'Tukar ke Bahasa Melayu' : 'Switch to English'}
    >
      <Globe size={15} />
      <span>{language === 'en' ? 'EN' : 'BM'}</span>
    </button>
  )
}
