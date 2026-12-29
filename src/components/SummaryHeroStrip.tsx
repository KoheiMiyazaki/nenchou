import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { PRESET_PROFILES, TAX_LAW_FY2026 } from '../data/taxRules2026';
import type { SimulationResult } from '../utils/taxCalculator';

interface SummaryHeroStripProps {
  result: SimulationResult;
  onApplyPreset: (presetId: string) => void;
  onClearAll: () => void;
  activePresetId: string | null;
}

function formatYen(value: number): string {
  return `${Math.round(value).toLocaleString('ja-JP')}円`;
}

export const SummaryHeroStrip: React.FC<SummaryHeroStripProps> = ({
  result,
  onApplyPreset,
  onClearAll,
  activePresetId,
}) => {
  return (
    <section aria-label="シミュレーション結果サマリー" className="space-y-4">
      {/* Unboxed quiet metadata + privacy & preset toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">{TAX_LAW_FY2026.fiscalYearLabel}準拠</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            入力データは端末保存・外部送信しません
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 whitespace-nowrap">モデルケース:</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_PROFILES.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-blue-50 text-blue-800 border-blue-200 font-semibold'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span aria-hidden="true" className="mr-1">
                    {preset.emoji}
                  </span>
                  {preset.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>すべてクリア</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Hero KPI Strip: User's explicitly requested friendly format */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* KPI 1: 節税効果👛 */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-700">節税効果👛</div>
            <div className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-emerald-700 font-numeric">
              {formatYen(result.taxSavingsTotal)}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 font-numeric">
            <span>所得税 {formatYen(result.taxSavingsIncomeTax)}</span>
            <span aria-hidden="true">·</span>
            <span>住民税 {formatYen(result.taxSavingsResidentTax)}</span>
            {result.reform2026BenefitIT > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-700 font-medium">
                  令和8年改正分 +{formatYen(result.reform2026BenefitIT)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* KPI 2: ふるさと納税可能額🐮 */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-700">ふるさと納税可能額🐮</div>
            <div className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-blue-700 font-numeric">
              {formatYen(result.furusatoLimit)}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 font-numeric">
            <span>自己負担2,000円上限</span>
            <span aria-hidden="true">·</span>
            <span>安全目安(90%) {formatYen(result.furusatoSafeLimit)}</span>
          </div>
        </div>

        {/* KPI 3: 年間税額・手取り目安 */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-700">控除後の年間税額合計</div>
            <div className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 font-numeric">
              {formatYen(result.totalTaxFinal)}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 font-numeric">
            <span>所得税 {formatYen(result.incomeTaxFinal)}</span>
            <span aria-hidden="true">·</span>
            <span>住民税 {formatYen(result.residentTaxFinal)}</span>
            <span aria-hidden="true">·</span>
            <span>限界税率 {(result.marginalIncomeTaxRate * 100).toFixed(0)}%</span>
          </div>
        </div>
      </div>
    </section>
  );
};
