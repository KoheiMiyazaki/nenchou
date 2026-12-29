import { useMemo, useState } from 'react';
import { Calculator, BarChart3, BookOpen } from 'lucide-react';
import {
  BLANK_RESET_INPUT,
  PRESET_PROFILES,
  type SimulationInput,
} from './data/taxRules2026';
import { runTaxSimulation } from './utils/taxCalculator';
import { Header, type AppSection } from './components/Header';
import { SummaryHeroStrip } from './components/SummaryHeroStrip';
import { InputWorkspace } from './components/InputWorkspace';
import { SimulationDashboard } from './components/SimulationDashboard';
import { Law2026Guide } from './components/Law2026Guide';
import { GlossaryView } from './components/GlossaryView';
import { OfflineIndicator } from './components/OfflineIndicator';

type MobileViewTab = 'input' | 'result' | 'reform2026' | 'glossary';

export default function App() {
  // セキュリティ・個人情報保護のため localStorage 等への永続化は一切行わず、メモリ上のみで保持する
  const [input, setInput] = useState<SimulationInput>(() => ({ ...PRESET_PROFILES[0].input }));
  const [activePresetId, setActivePresetId] = useState<string | null>(PRESET_PROFILES[0].id);
  const [activeSection, setActiveSection] = useState<AppSection>('simulator');
  const [mobileTab, setMobileTab] = useState<MobileViewTab>('input');

  const result = useMemo(() => runTaxSimulation(input), [input]);

  const handleFieldChange = <K extends keyof SimulationInput>(
    key: K,
    value: SimulationInput[K]
  ) => {
    setActivePresetId(null);
    setInput((prev) => {
      const next: SimulationInput = {
        ...prev,
        [key]: value,
      };

      if (key === 'salaryInputMode' && value === 'monthly_bonus') {
        const currentCombined =
          prev.monthlySalary * 12 + prev.bonusPerTime * prev.bonusCountPerYear;
        if (currentCombined !== prev.annualSalary) {
          if (prev.annualSalary <= 0) {
            next.monthlySalary = 0;
            next.bonusPerTime = 0;
          } else if (prev.bonusCountPerYear > 0) {
            const approxMonthly =
              Math.floor((prev.annualSalary * 0.75) / 12 / 1_000) * 1_000;
            const remainder = Math.max(0, prev.annualSalary - approxMonthly * 12);
            next.monthlySalary = approxMonthly;
            next.bonusPerTime = Math.round(remainder / prev.bonusCountPerYear);
            next.annualSalary =
              next.monthlySalary * 12 + next.bonusPerTime * next.bonusCountPerYear;
          } else {
            next.monthlySalary = Math.round(prev.annualSalary / 12);
            next.bonusPerTime = 0;
            next.annualSalary = next.monthlySalary * 12;
          }
        }
      } else if (
        key === 'monthlySalary' ||
        key === 'bonusPerTime' ||
        key === 'bonusCountPerYear'
      ) {
        next.annualSalary =
          next.monthlySalary * 12 + next.bonusPerTime * next.bonusCountPerYear;
      }

      return next;
    });
  };

  const handleApplyPreset = (presetId: string) => {
    const found = PRESET_PROFILES.find((p) => p.id === presetId);
    if (!found) return;
    setInput((prev) => ({
      ...found.input,
      salaryInputMode: prev.salaryInputMode,
    }));
    setActivePresetId(found.id);
  };

  const handleClearAll = () => {
    setInput((prev) => ({
      ...BLANK_RESET_INPUT,
      salaryInputMode: prev.salaryInputMode,
    }));
    setActivePresetId(null);
  };

  const handleSelectSection = (section: AppSection) => {
    setActiveSection(section);
    if (section === 'simulator') {
      setMobileTab('input');
    } else if (section === 'reform2026') {
      setMobileTab('reform2026');
    } else {
      setMobileTab('glossary');
    }
  };

  const handleMobileTabChange = (tab: MobileViewTab) => {
    setMobileTab(tab);
    if (tab === 'input' || tab === 'result') {
      setActiveSection('simulator');
    } else if (tab === 'reform2026') {
      setActiveSection('reform2026');
    } else {
      setActiveSection('glossary');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onResetInputs={handleClearAll}
      />

      {/* モバイル用コンパクト上部サマリーバー（高さ抑止で画面の15%未満） */}
      {activeSection === 'simulator' && (
        <div className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 truncate">節税効果👛</div>
              <div className="text-sm sm:text-base font-bold text-emerald-700 font-numeric truncate">
                {result.taxSavingsTotal.toLocaleString('ja-JP')}円
              </div>
            </div>
            <div className="min-w-0 border-l border-slate-200 pl-3">
              <div className="text-[11px] font-medium text-slate-500 truncate">
                ふるさと納税可能額🐮
              </div>
              <div className="text-sm sm:text-base font-bold text-blue-700 font-numeric truncate">
                {result.furusatoLimit.toLocaleString('ja-JP')}円
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-6">
        {activeSection === 'simulator' && (
          <>
            <SummaryHeroStrip
              result={result}
              onApplyPreset={handleApplyPreset}
              onClearAll={handleClearAll}
              activePresetId={activePresetId}
            />

            {/* デスクトップ：12カラム分割ダッシュボード / モバイル：タブ切替 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div
                className={`lg:col-span-7 ${
                  mobileTab === 'input' ? 'block' : 'hidden lg:block'
                }`}
              >
                <InputWorkspace input={input} result={result} onChange={handleFieldChange} />
              </div>

              <div
                className={`lg:col-span-5 lg:sticky lg:top-6 ${
                  mobileTab === 'result' ? 'block' : 'hidden lg:block'
                }`}
              >
                <SimulationDashboard
                  input={input}
                  result={result}
                  onChangePlannedFurusato={(amt) =>
                    handleFieldChange('plannedFurusatoAmount', amt)
                  }
                />
              </div>
            </div>
          </>
        )}

        {activeSection === 'reform2026' && <Law2026Guide />}

        {activeSection === 'glossary' && <GlossaryView />}
      </main>

      {/* フッター（簡潔な法的免責・プライバシー注記のみ） */}
      <footer className="hidden lg:block border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            年末調整ナビ2026 · 令和8年度税制改正（所得税・個人住民税）概算シミュレーター
          </span>
          <span>
            ※計算結果は概算目安です。すべての計算はブラウザメモリ内で完結し、入力内容は保存・送信されません。
          </span>
        </div>
      </footer>

      {/* モバイル用下部タブナビゲーション（親指操作ゾーン） */}
      <nav
        aria-label="モバイルナビゲーション"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          <button
            type="button"
            onClick={() => handleMobileTabChange('input')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'input' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <Calculator className="w-5 h-5" aria-hidden="true" />
            <span>条件入力</span>
          </button>
          <button
            type="button"
            onClick={() => handleMobileTabChange('result')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'result' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
            <span>結果・内訳</span>
          </button>
          <button
            type="button"
            onClick={() => handleMobileTabChange('reform2026')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'reform2026' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-5 h-5" aria-hidden="true" />
            <span>令和8年改正</span>
          </button>
          <button
            type="button"
            onClick={() => handleMobileTabChange('glossary')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              mobileTab === 'glossary' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <span className="text-lg leading-none" aria-hidden="true">
              🔰
            </span>
            <span>初心者ガイド</span>
          </button>
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
