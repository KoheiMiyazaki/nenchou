import React, { useState } from 'react';
import { Briefcase, Users, Home, Shield, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { TAX_LAW_FY2026, type SimulationInput } from '../data/taxRules2026';
import type { SimulationResult } from '../utils/taxCalculator';
import { NumericInputField } from './NumericInputField';

export type InputTabId = 'income' | 'family' | 'housing' | 'insurance';

interface InputWorkspaceProps {
  input: SimulationInput;
  result: SimulationResult;
  onChange: <K extends keyof SimulationInput>(key: K, value: SimulationInput[K]) => void;
}

const INPUT_TABS: { id: InputTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'income', label: '収入・社保', icon: Briefcase },
  { id: 'family', label: '家族・扶養', icon: Users },
  { id: 'housing', label: '住宅ローン', icon: Home },
  { id: 'insurance', label: '保険・iDeCo', icon: Shield },
];

interface CounterRowProps {
  label: string;
  subLabel?: string;
  value: number;
  onChange: (next: number) => void;
  max?: number;
}

const CounterRow: React.FC<CounterRowProps> = ({
  label,
  subLabel,
  value,
  onChange,
  max = 10,
}) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0">
    <div className="min-w-0">
      <div className="text-sm font-medium text-slate-800">{label}</div>
      {subLabel && <div className="text-xs text-slate-500 mt-0.5">{subLabel}</div>}
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value <= 0}
        aria-label={`${label}を減らす`}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-8 text-center text-base font-bold text-slate-900 font-numeric">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`${label}を増やす`}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  </div>
);

export const InputWorkspace: React.FC<InputWorkspaceProps> = ({ input, result, onChange }) => {
  const [activeTab, setActiveTab] = useState<InputTabId>('income');
  const activeIndex = INPUT_TABS.findIndex((t) => t.id === activeTab);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Segmented Control Bar */}
      <div className="p-2 bg-slate-50 border-b border-slate-200">
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          role="tablist"
          aria-label="入力カテゴリ"
        >
          {INPUT_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-blue-700 font-semibold shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-5 sm:p-6 space-y-6">
        {activeTab === 'income' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">給与収入と社会保険料</h2>
                <p className="text-xs text-slate-500 mt-1">
                  源泉徴収票の年収、または毎月の月収と賞与から今年の額面年収を計算できます。令和8年分は最低74万円の給与所得控除と最大104万円の基礎控除が自動適用されます。
                </p>
              </div>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => onChange('salaryInputMode', 'annual')}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    input.salaryInputMode === 'annual'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  年収で入力
                </button>
                <button
                  type="button"
                  onClick={() => onChange('salaryInputMode', 'monthly_bonus')}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    input.salaryInputMode === 'monthly_bonus'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  月収・賞与で入力
                </button>
              </div>
            </div>

            {input.salaryInputMode === 'annual' ? (
              <NumericInputField
                id="annualSalary"
                label="今年の給与収入（額面年収）"
                value={input.annualSalary}
                onChange={(val) => onChange('annualSalary', val)}
                min={0}
                max={50_000_000}
                step={100_000}
                showSlider
                sliderMax={15_000_000}
                quickSteps={[
                  { label: '350万', value: 3_500_000 },
                  { label: '450万', value: 4_500_000 },
                  { label: '550万', value: 5_500_000 },
                  { label: '700万', value: 7_000_000 },
                  { label: '900万', value: 9_000_000 },
                  { label: '1,200万', value: 12_000_000 },
                ]}
                helperText={`給与所得控除: ${result.salaryDeduction.toLocaleString('ja-JP')}円 / 給与所得金額: ${result.totalIncome.toLocaleString('ja-JP')}円`}
              />
            ) : (
              <div className="space-y-5">
                <NumericInputField
                  id="monthlySalary"
                  label="月収（額面・1ヶ月分 × 12ヶ月）"
                  value={input.monthlySalary}
                  onChange={(val) => onChange('monthlySalary', val)}
                  min={0}
                  max={3_000_000}
                  step={10_000}
                  showSlider
                  sliderMax={1_000_000}
                  quickSteps={[
                    { label: '25万', value: 250_000 },
                    { label: '30万', value: 300_000 },
                    { label: '35万', value: 350_000 },
                    { label: '45万', value: 450_000 },
                    { label: '60万', value: 600_000 },
                  ]}
                  helperText={`12ヶ月分の小計: ${(input.monthlySalary * 12).toLocaleString('ja-JP')}円`}
                />

                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-800">賞与（ボーナス）の年間回数</div>
                      <div className="text-xs text-slate-500">
                        年間の支給回数を選択してください
                      </div>
                    </div>
                    <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                      {[0, 1, 2, 3, 4].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => onChange('bonusCountPerYear', count)}
                          className={`min-h-[38px] min-w-[44px] px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer font-numeric ${
                            input.bonusCountPerYear === count
                              ? 'bg-white text-slate-900 shadow-xs font-semibold'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {count === 0 ? 'なし' : `年${count}回`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {input.bonusCountPerYear > 0 && (
                    <NumericInputField
                      id="bonusPerTime"
                      label={`1回あたりの賞与（額面 × 年${input.bonusCountPerYear}回）`}
                      value={input.bonusPerTime}
                      onChange={(val) => onChange('bonusPerTime', val)}
                      min={0}
                      max={10_000_000}
                      step={50_000}
                      showSlider
                      sliderMax={2_500_000}
                      quickSteps={[
                        { label: '30万', value: 300_000 },
                        { label: '50万', value: 500_000 },
                        { label: '70万', value: 700_000 },
                        { label: '100万', value: 1_000_000 },
                        { label: '150万', value: 1_500_000 },
                      ]}
                      helperText={`賞与の年間小計: ${(input.bonusPerTime * input.bonusCountPerYear).toLocaleString('ja-JP')}円`}
                    />
                  )}
                </div>

                {/* 計算された年収サマリー */}
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      合算された年間給与収入（額面年収）
                    </span>
                    <span className="text-lg font-bold text-slate-900 font-numeric">
                      {input.annualSalary.toLocaleString('ja-JP')}円
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-numeric">
                    月収 {input.monthlySalary.toLocaleString('ja-JP')}円 × 12ヶ月
                    {input.bonusCountPerYear > 0
                      ? ` ＋ 賞与 ${input.bonusPerTime.toLocaleString('ja-JP')}円 × 年${input.bonusCountPerYear}回`
                      : '（賞与なし）'}
                    {' · '}給与所得金額 {result.totalIncome.toLocaleString('ja-JP')}円
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-800">年齢区分（介護保険料判定）</div>
                  <div className="text-xs text-slate-500">
                    40歳〜64歳は介護保険料が社会保険料に含まれます
                  </div>
                </div>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => onChange('isOver40', false)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      !input.isOver40
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    40歳未満
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange('isOver40', true)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      input.isOver40
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    40歳〜64歳
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-800">社会保険料の計算方法</div>
                  <div className="text-xs text-slate-500 font-numeric">
                    現在の適用額: {result.socialInsurance.toLocaleString('ja-JP')}円
                  </div>
                </div>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => onChange('socialInsuranceMode', 'auto')}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      input.socialInsuranceMode === 'auto'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    年収から自動概算
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange('socialInsuranceMode', 'manual')}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      input.socialInsuranceMode === 'manual'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    金額を手入力
                  </button>
                </div>
              </div>

              {input.socialInsuranceMode === 'manual' && (
                <NumericInputField
                  id="manualSocialInsurance"
                  label="社会保険料等の年間支払額"
                  value={input.manualSocialInsurance}
                  onChange={(val) => onChange('manualSocialInsurance', val)}
                  min={0}
                  max={5_000_000}
                  step={10_000}
                  helperText="健康保険・厚生年金・雇用保険・国民年金等の合計額を入力してください。"
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'family' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">家族構成・扶養控除</h2>
              <p className="text-xs text-slate-500 mt-1">
                令和8年分より配偶者・扶養親族の合計所得要件が62万円以下（給与収入136万円以下）に緩和され、19〜22歳向けの「特定親族特別控除」が新設されました。
              </p>
            </div>

            {/* 配偶者 */}
            <div className="space-y-4 pb-5 border-b border-slate-100">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">配偶者（夫・妻）の有無</div>
                  <div className="text-xs text-slate-500">
                    本人の合計所得1,000万円（年収約1,195万円）以下が対象
                  </div>
                </div>
                <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => onChange('hasSpouse', false)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      !input.hasSpouse
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    なし
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange('hasSpouse', true)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      input.hasSpouse
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    あり
                  </button>
                </div>
              </div>

              {input.hasSpouse && (
                <div className="space-y-4 pt-2">
                  <NumericInputField
                    id="spouseIncome"
                    label="配偶者の給与収入（年収）"
                    value={input.spouseIncome}
                    onChange={(val) => onChange('spouseIncome', val)}
                    min={0}
                    max={10_000_000}
                    step={50_000}
                    showSlider
                    sliderMax={2_500_000}
                    quickSteps={[
                      { label: '0円', value: 0 },
                      { label: '103万', value: 1_030_000 },
                      { label: '136万', value: 1_360_000 },
                      { label: '160万', value: 1_600_000 },
                      { label: '201万', value: 2_010_000 },
                    ]}
                    helperText="給与収入136万円以下で配偶者控除、136万円超〜207万円以下で配偶者特別控除が段階適用されます。"
                  />

                  <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={input.isSpouseElderly}
                      onChange={(e) => onChange('isSpouseElderly', e.target.checked)}
                      className="w-5 h-5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span className="text-sm text-slate-700">配偶者が70歳以上（老人控除対象配偶者）</span>
                  </label>
                </div>
              )}
            </div>

            {/* 扶養親族 */}
            <div>
              <div className="text-sm font-semibold text-slate-900 mb-2">扶養親族の人数（原則：年収136万円以下）</div>
              <CounterRow
                label="16歳未満の子ども（年少扶養）"
                subLabel="扶養控除額は0円ですが、生命保険料控除特例(6万円)の判定に連動します"
                value={input.dependentsUnder16}
                onChange={(v) => onChange('dependentsUnder16', v)}
              />
              <CounterRow
                label="一般扶養親族（16〜18歳・23〜69歳）"
                subLabel="所得税38万円 · 住民税33万円"
                value={input.dependentsGeneral}
                onChange={(v) => onChange('dependentsGeneral', v)}
              />
              <CounterRow
                label="特定扶養親族（19〜22歳・年収136万円以下）"
                subLabel="所得税63万円 · 住民税45万円"
                value={input.dependentsSpecific}
                onChange={(v) => onChange('dependentsSpecific', v)}
              />
              <CounterRow
                label="老人扶養親族（70歳以上・同居老親）"
                subLabel="所得税58万円 · 住民税45万円"
                value={input.dependentsElderlyLivingTogether}
                onChange={(v) => onChange('dependentsElderlyLivingTogether', v)}
              />
              <CounterRow
                label="老人扶養親族（70歳以上・別居等）"
                subLabel="所得税48万円 · 住民税38万円"
                value={input.dependentsElderlyOther}
                onChange={(v) => onChange('dependentsElderlyOther', v)}
              />
            </div>

            {/* 令和8年新設 特定親族特別控除 */}
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  特定親族特別控除（令和8年新設）
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  19歳以上23歳未満で給与収入136万円超〜197万円以下（合計所得62万円超〜123万円以下）の大学生などの子どもが対象です。
                </p>
              </div>
              <CounterRow
                label="該当する19〜22歳の親族の人数"
                value={input.specificRelativeCount}
                onChange={(v) => onChange('specificRelativeCount', v)}
                max={5}
              />
              {input.specificRelativeCount > 0 && (
                <NumericInputField
                  id="specificRelativeAvgSalary"
                  label="対象親族の給与収入（1人あたり目安）"
                  value={input.specificRelativeAvgSalary}
                  onChange={(val) => onChange('specificRelativeAvgSalary', val)}
                  min={1_000_000}
                  max={2_500_000}
                  step={50_000}
                  showSlider
                  sliderMax={2_100_000}
                  quickSteps={[
                    { label: '150万（控除63万）', value: 1_500_000 },
                    { label: '165万（控除51万）', value: 1_650_000 },
                    { label: '180万（控除21万）', value: 1_800_000 },
                    { label: '195万（控除3万）', value: 1_950_000 },
                  ]}
                />
              )}
            </div>

            {/* その他人的控除 */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="text-sm font-semibold text-slate-900">その他の人的控除</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={input.isSingleParent}
                    onChange={(e) => onChange('isSingleParent', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-xs sm:text-sm text-slate-800">ひとり親控除</span>
                </label>
                <label className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={input.isWidow}
                    disabled={input.isSingleParent}
                    onChange={(e) => onChange('isWidow', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700 disabled:opacity-40"
                  />
                  <span className="text-xs sm:text-sm text-slate-800">寡婦控除</span>
                </label>
                <label className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={input.isWorkingStudent}
                    onChange={(e) => onChange('isWorkingStudent', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-xs sm:text-sm text-slate-800">勤労学生控除</span>
                </label>
              </div>
              <CounterRow
                label="一般障害者（本人・扶養親族）"
                subLabel="1人につき所得税27万円 · 住民税26万円"
                value={input.disabilityGeneralCount}
                onChange={(v) => onChange('disabilityGeneralCount', v)}
                max={5}
              />
              <CounterRow
                label="特別障害者（本人・扶養親族）"
                subLabel="1人につき所得税40万円 · 住民税30万円"
                value={input.disabilitySpecialCount}
                onChange={(v) => onChange('disabilitySpecialCount', v)}
                max={5}
              />
            </div>
          </div>
        )}

        {activeTab === 'housing' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">住宅ローン控除（税額控除）</h2>
              <p className="text-xs text-slate-500 mt-1">
                年末ローン残高の0.7%を所得税（引ききれない分は翌年度住民税から最大97,500円）から直接差し引きます。
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="text-sm font-semibold text-slate-900">住宅ローン控除の適用</div>
                <div className="text-xs text-slate-500">
                  2年目以降は会社への残高証明書提出で年末調整に対応
                </div>
              </div>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => onChange('hasHousingLoan', false)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    !input.hasHousingLoan
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  なし
                </button>
                <button
                  type="button"
                  onClick={() => onChange('hasHousingLoan', true)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    input.hasHousingLoan
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  あり
                </button>
              </div>
            </div>

            {input.hasHousingLoan && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span className="text-sm font-medium text-slate-800">入力方式</span>
                  <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => onChange('housingLoanInputMode', 'balance')}
                      className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        input.housingLoanInputMode === 'balance'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      年末残高から自動計算
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange('housingLoanInputMode', 'direct')}
                      className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        input.housingLoanInputMode === 'direct'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      控除額を直接入力
                    </button>
                  </div>
                </div>

                {input.housingLoanInputMode === 'balance' ? (
                  <>
                    <NumericInputField
                      id="housingLoanBalance"
                      label="住宅ローンの年末残高（予定額）"
                      value={input.housingLoanBalance}
                      onChange={(val) => onChange('housingLoanBalance', val)}
                      min={0}
                      max={100_000_000}
                      step={500_000}
                      showSlider
                      sliderMax={60_000_000}
                      quickSteps={[
                        { label: '2,000万', value: 20_000_000 },
                        { label: '3,000万', value: 30_000_000 },
                        { label: '4,000万', value: 40_000_000 },
                        { label: '5,000万', value: 50_000_000 },
                      ]}
                    />

                    <div className="space-y-2">
                      <label htmlFor="housingCategory" className="block text-sm font-medium text-slate-800">
                        住宅の省エネ区分
                      </label>
                      <select
                        id="housingCategory"
                        value={input.housingCategory}
                        onChange={(e) => onChange('housingCategory', e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {TAX_LAW_FY2026.housingLoan.categories.map((cat) => {
                          const cap = input.isChildCareOrYoungCouple
                            ? cat.childCareCap
                            : cat.standardCap;
                          return (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}（借入限度額 {(cap / 10_000).toLocaleString()}万円）
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <label className="flex items-start gap-3 min-h-[44px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={input.isChildCareOrYoungCouple}
                        onChange={(e) => onChange('isChildCareOrYoungCouple', e.target.checked)}
                        className="mt-0.5 w-5 h-5 rounded border-slate-300 text-blue-700"
                      />
                      <span className="text-sm text-slate-700">
                        子育て世帯・若者夫婦世帯の上乗せ特例を適用（19歳未満の子がいる、または夫婦いずれかが40歳未満）
                      </span>
                    </label>
                  </>
                ) : (
                  <NumericInputField
                    id="directHousingCredit"
                    label="住宅借入金等特別控除額（年額）"
                    value={input.directHousingCredit}
                    onChange={(val) => onChange('directHousingCredit', val)}
                    min={0}
                    max={500_000}
                    step={5_000}
                    helperText="旧制度（1%控除）や特定居住用の控除額が確定している場合はこちらに入力できます。"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'insurance' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">保険料控除・iDeCo等</h2>
              <p className="text-xs text-slate-500 mt-1">
                1年間に支払った保険料・掛金を入力してください（控除額ではなく「支払金額」を入力すると自動計算されます）。
              </p>
            </div>

            {result.hasDependentUnder23 && (
              <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                <strong>令和8年特例が自動適用中です：</strong>
                23歳未満の扶養親族がいるため、新契約の一般生命保険料控除の所得税上限が通常の4万円から
                <strong>6万円</strong>に拡大されています。
              </div>
            )}

            <div className="space-y-5">
              <NumericInputField
                id="lifeInsuranceGeneralNew"
                label="一般生命保険料（新契約・年額）"
                value={input.lifeInsuranceGeneralNew}
                onChange={(val) => onChange('lifeInsuranceGeneralNew', val)}
                min={0}
                max={500_000}
                step={5_000}
                quickSteps={[
                  { label: '4万円', value: 40_000 },
                  { label: '8万円', value: 80_000 },
                  { label: '10万円', value: 100_000 },
                ]}
                helperText={
                  result.hasDependentUnder23
                    ? '支払額8万円超で上限6万円控除（23歳未満扶養特例）'
                    : '支払額8万円超で上限4万円控除'
                }
              />

              <NumericInputField
                id="lifeInsuranceMedical"
                label="介護医療保険料（年額）"
                value={input.lifeInsuranceMedical}
                onChange={(val) => onChange('lifeInsuranceMedical', val)}
                min={0}
                max={500_000}
                step={5_000}
                helperText="支払額8万円超で所得税上限4万円控除"
              />

              <NumericInputField
                id="lifeInsurancePensionNew"
                label="個人年金保険料（新契約・年額）"
                value={input.lifeInsurancePensionNew}
                onChange={(val) => onChange('lifeInsurancePensionNew', val)}
                min={0}
                max={500_000}
                step={5_000}
                helperText="支払額8万円超で所得税上限4万円控除（生命保険全体で上限12万円）"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <NumericInputField
                  id="lifeInsuranceGeneralOld"
                  label="一般生命（旧契約・年額）"
                  value={input.lifeInsuranceGeneralOld}
                  onChange={(val) => onChange('lifeInsuranceGeneralOld', val)}
                  min={0}
                  max={500_000}
                  step={5_000}
                />
                <NumericInputField
                  id="lifeInsurancePensionOld"
                  label="個人年金（旧契約・年額）"
                  value={input.lifeInsurancePensionOld}
                  onChange={(val) => onChange('lifeInsurancePensionOld', val)}
                  min={0}
                  max={500_000}
                  step={5_000}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-5">
                <NumericInputField
                  id="earthquakeInsurance"
                  label="地震保険料（年額）"
                  value={input.earthquakeInsurance}
                  onChange={(val) => onChange('earthquakeInsurance', val)}
                  min={0}
                  max={200_000}
                  step={5_000}
                  helperText="所得税は支払額全額（上限5万円）、住民税は1/2（上限2.5万円）を控除"
                />

                <NumericInputField
                  id="idecoAnnual"
                  label="iDeCo・小規模企業共済等掛金（年額）"
                  value={input.idecoAnnual}
                  onChange={(val) => onChange('idecoAnnual', val)}
                  min={0}
                  max={1_000_000}
                  step={12_000}
                  showSlider
                  sliderMax={816_000}
                  quickSteps={[
                    { label: '月1.2万 (14.4万)', value: 144_000 },
                    { label: '月2.0万 (24万)', value: 240_000 },
                    { label: '月2.3万 (27.6万)', value: 276_000 },
                  ]}
                  helperText="掛金の全額が所得控除となり、所得税・住民税の両方が軽減されます。"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step Navigation Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => setActiveTab(INPUT_TABS[activeIndex - 1].id)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>前の項目</span>
          </button>

          <span className="text-xs text-slate-500 font-numeric">
            {activeIndex + 1} / {INPUT_TABS.length}
          </span>

          <button
            type="button"
            disabled={activeIndex === INPUT_TABS.length - 1}
            onClick={() => setActiveTab(INPUT_TABS[activeIndex + 1].id)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>次の項目</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
