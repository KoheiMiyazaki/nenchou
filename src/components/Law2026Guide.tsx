import React from 'react';
import { TAX_LAW_FY2026 } from '../data/taxRules2026';

export const Law2026Guide: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
          令和8年度（2026年分）年末調整・税制改正のポイント
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
          令和8年12月施行の税制改正により、所得税の基礎控除・給与所得控除の引き上げ、19〜22歳向けの「特定親族特別控除」の新設、子育て世帯の生命保険料控除拡充などが令和8年分の年末調整から適用されます。
        </p>
      </div>

      {/* 1. 基礎控除・給与所得控除の引き上げ */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          1. 基礎控除（最大104万円）と給与所得控除（最低74万円）の引き上げ
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          令和8・9年分の時限措置を含め、給与所得控除の最低保障額が74万円に、基礎控除が合計所得金額に応じて最大104万円に引き上げられました。これにより給与収入のみの場合、所得税のかからないライン（いわゆる「178万円の壁」）まで非課税枠が拡大しています。
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">納税者本人の合計所得金額</th>
                <th className="py-2.5 px-4 font-semibold text-right">令和8・9年分 基礎控除額</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TAX_LAW_FY2026.incomeTaxBasicDeduction.slice(0, 5).map((tier) => (
                <tr key={tier.label} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-4 text-slate-800">{tier.label}</td>
                  <td className="py-2.5 px-4 text-right font-semibold text-slate-900 font-numeric">
                    {tier.amount.toLocaleString('ja-JP')}円
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 特定親族特別控除と扶養要件の見直し */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          2. 扶養・配偶者の所得要件緩和と「特定親族特別控除」の新設
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          配偶者控除や扶養控除の対象となる合計所得金額の上限が58万円から<strong>62万円以下（給与収入136万円以下）</strong>に引き上げられました。さらに19歳以上23歳未満の子等については、62万円を超えても123万円以下（給与収入約197万円以下）まで段階的に控除が受けられる「特定親族特別控除」が適用されます。
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">特定親族（19〜22歳）の合計所得</th>
                <th className="py-2.5 px-4 font-semibold text-right">所得税 控除額</th>
                <th className="py-2.5 pl-4 font-semibold text-right">住民税 控除額</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TAX_LAW_FY2026.specificRelativeSpecialTiers.map((tier) => (
                <tr key={tier.maxRelativeIncome} className="hover:bg-slate-50/70">
                  <td className="py-2 pr-4 text-slate-800 font-numeric">
                    {(tier.maxRelativeIncome / 10_000).toLocaleString()}万円以下
                  </td>
                  <td className="py-2 px-4 text-right font-semibold text-slate-900 font-numeric">
                    {(tier.incomeTaxAmount / 10_000).toLocaleString()}万円
                  </td>
                  <td className="py-2 pl-4 text-right font-medium text-slate-700 font-numeric">
                    {(tier.residentTaxAmount / 10_000).toLocaleString()}万円
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. 子育て世帯の生命保険料控除＆住宅ローン控除 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            3. 子育て世帯の生命保険料控除（上限6万円）
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            23歳未満の扶養親族（16歳未満の子も含む）がいる場合、令和8・9年分の所得税における新契約「一般生命保険料控除」の限度額が4万円から<strong>6万円</strong>に引き上げられています（支払保険料8万円超で上限6万円）。
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            4. 住宅ローン控除の子育て世帯優遇と住民税引継ぎ
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            年末残高の0.7%を税額控除する制度が延長され、19歳未満の子がいる世帯や40歳未満の夫婦世帯には借入限度額の上乗せが適用されます。所得税から引ききれない分は翌年度住民税から最大97,500円まで控除されます。
          </p>
        </section>
      </div>
    </div>
  );
};
