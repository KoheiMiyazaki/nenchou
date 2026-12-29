import React from 'react';
import type { SimulationInput } from '../data/taxRules2026';
import type { SimulationResult } from '../utils/taxCalculator';

interface SimulationDashboardProps {
  input: SimulationInput;
  result: SimulationResult;
  onChangePlannedFurusato: (amount: number) => void;
}

function formatYen(val: number): string {
  return `${Math.round(val).toLocaleString('ja-JP')}円`;
}

export const SimulationDashboard: React.FC<SimulationDashboardProps> = ({
  input,
  result,
  onChangePlannedFurusato,
}) => {
  const maxTaxBar = Math.max(1, result.totalTaxWithoutDeclared);
  const beforeITPct = (result.incomeTaxWithoutDeclared / maxTaxBar) * 100;
  const beforeRTPct = (result.residentTaxWithoutDeclared / maxTaxBar) * 100;
  const afterITPct = (result.incomeTaxFinal / maxTaxBar) * 100;
  const afterRTPct = (result.residentTaxFinal / maxTaxBar) * 100;

  const activeContributions = result.contributions.filter(
    (c) => c.taxSavedTotal > 0 || c.incomeTaxDeduction > 0 || c.residentTaxDeduction > 0
  );

  const furusatoRatio =
    result.furusatoLimit > 0
      ? Math.min(100, Math.round((input.plannedFurusatoAmount / result.furusatoLimit) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* 1. 控除前 vs 控除後の税金比較（SVG可視化） */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">年末調整による税額の変化</h2>
          <span className="text-xs font-semibold text-emerald-700 font-numeric">
            合計 -{formatYen(result.taxSavingsTotal)}
          </span>
        </div>

        <div className="space-y-3.5">
          {/* 控除申告なし */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">各種控除の申告なし（基準税額）</span>
              <span className="font-semibold text-slate-800 font-numeric">
                {formatYen(result.totalTaxWithoutDeclared)}
              </span>
            </div>
            <svg
              viewBox="0 0 400 20"
              className="w-full h-5 rounded-md overflow-hidden bg-slate-100"
              role="img"
              aria-label={`控除申告なしの税額合計 ${formatYen(result.totalTaxWithoutDeclared)}`}
            >
              <rect x="0" y="0" width={beforeITPct * 4} height="20" fill="#64748B" />
              <rect
                x={beforeITPct * 4}
                y="0"
                width={beforeRTPct * 4}
                height="20"
                fill="#94A3B8"
              />
            </svg>
          </div>

          {/* 控除適用後 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">年末調整の控除適用後</span>
              <span className="font-bold text-slate-900 font-numeric">
                {formatYen(result.totalTaxFinal)}
              </span>
            </div>
            <svg
              viewBox="0 0 400 20"
              className="w-full h-5 rounded-md overflow-hidden bg-slate-100"
              role="img"
              aria-label={`控除適用後の税額合計 ${formatYen(result.totalTaxFinal)}`}
            >
              <rect x="0" y="0" width={afterITPct * 4} height="20" fill="#1D4ED8" />
              <rect
                x={afterITPct * 4}
                y="0"
                width={afterRTPct * 4}
                height="20"
                fill="#60A5FA"
              />
            </svg>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" />
              所得税（復興税込）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-400 inline-block" />
              住民税（翌年度課税）
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="text-slate-500">手取り年間目安</div>
            <div className="mt-0.5 text-base font-bold text-slate-900 font-numeric">
              {formatYen(result.estimatedTakeHome)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">令和8年 基礎控除（所得税）</div>
            <div className="mt-0.5 text-base font-bold text-slate-900 font-numeric">
              {formatYen(result.basicDeductionIT)}
            </div>
          </div>
        </div>
      </section>

      {/* 2. 控除項目別の節税寄与リスト */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">控除別の節税効果内訳</h2>
          <span className="text-xs text-slate-500">所得税＋住民税の合計効果</span>
        </div>

        {activeContributions.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            左側のタブから配偶者・扶養・住宅ローン・保険料・iDeCoを入力すると、各控除の節税効果額がリアルタイムに表示されます。
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeContributions.map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-800">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5 font-numeric">
                    {item.isTaxCredit
                      ? `税額控除額: 所得税 ${formatYen(item.incomeTaxDeduction)} / 住民税 ${formatYen(item.residentTaxDeduction)}`
                      : `控除額: 所得税 ${formatYen(item.incomeTaxDeduction)} / 住民税 ${formatYen(item.residentTaxDeduction)}`}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>
                <div className="text-sm font-bold text-emerald-700 font-numeric whitespace-nowrap shrink-0">
                  +{formatYen(item.taxSavedTotal)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. ふるさと納税 寄附シミュレーション */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">ふるさと納税 寄附シミュレーション</h2>
          <span className="text-xs font-semibold text-blue-700 font-numeric">
            上限 {formatYen(result.furusatoLimit)}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="plannedFurusato" className="font-medium text-slate-700">
              今年の寄附予定額
            </label>
            <span className="text-sm font-bold text-slate-900 font-numeric">
              {formatYen(input.plannedFurusatoAmount)}
            </span>
          </div>
          <input
            id="plannedFurusato"
            type="range"
            min={0}
            max={Math.max(100_000, Math.ceil((result.furusatoLimit * 1.25) / 10_000) * 10_000)}
            step={1_000}
            value={input.plannedFurusatoAmount}
            onChange={(e) => onChangePlannedFurusato(Number(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-700"
          />
          <div className="flex items-center justify-between text-xs text-slate-500 font-numeric">
            <span>0円</span>
            <span>安全目安 {formatYen(result.furusatoSafeLimit)}</span>
            <span>上限 {formatYen(result.furusatoLimit)}</span>
          </div>
        </div>

        {/* ゲージバー */}
        <div className="space-y-1">
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                result.plannedFurusatoEffect.isWithinLimit ? 'bg-blue-700' : 'bg-amber-600'
              }`}
              style={{ width: `${furusatoRatio}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span
              className={
                result.plannedFurusatoEffect.isWithinLimit
                  ? 'text-emerald-700 font-medium'
                  : 'text-amber-700 font-semibold'
              }
            >
              {result.plannedFurusatoEffect.isWithinLimit
                ? '上限額以内（自己負担約2,000円）'
                : '上限超過（自己負担が増えています）'}
            </span>
            <span className="font-numeric text-slate-700">
              実質自己負担: <strong>{formatYen(result.plannedFurusatoEffect.netSelfBurden)}</strong>
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs text-slate-600 font-numeric">
          <div>
            <span>所得税の還付目安</span>
            <div className="font-semibold text-slate-900 mt-0.5">
              {formatYen(result.plannedFurusatoEffect.taxReductionIT)}
            </div>
          </div>
          <div>
            <span>翌年度住民税の控除目安</span>
            <div className="font-semibold text-slate-900 mt-0.5">
              {formatYen(result.plannedFurusatoEffect.taxReductionRT)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
