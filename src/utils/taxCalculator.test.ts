import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLANK_RESET_INPUT,
  INITIAL_EMPTY_INPUT,
  PRESET_PROFILES,
  type SimulationInput,
} from '../data/taxRules2026.ts';
import {
  calcApproxSocialInsurance,
  calcHousingCreditCap,
  calcLifeInsuranceDeduction,
  calcSalaryDeduction,
  calcSpecificRelativeSpecialDeduction,
  calcSpouseDeduction,
  runTaxSimulation,
} from './taxCalculator.ts';

function makeInput(overrides: Partial<SimulationInput> = {}): SimulationInput {
  return {
    ...INITIAL_EMPTY_INPUT,
    ...overrides,
  };
}

describe('令和8年分 給与所得控除・社会保険料概算', () => {
  it('給与所得控除の最低保障額74万円と各収入区分が正しく計算される', () => {
    assert.equal(calcSalaryDeduction(0), 0);
    assert.equal(calcSalaryDeduction(500_000), 500_000);
    assert.equal(calcSalaryDeduction(1_780_000), 740_000);
    assert.equal(calcSalaryDeduction(1_900_000), 740_000);
    assert.equal(calcSalaryDeduction(2_200_000), 740_000);
    assert.equal(calcSalaryDeduction(3_000_000), 980_000); // 300万×30% + 8万
    assert.equal(calcSalaryDeduction(5_000_000), 1_440_000); // 500万×20% + 44万
    assert.equal(calcSalaryDeduction(8_000_000), 1_900_000); // 800万×10% + 110万
    assert.equal(calcSalaryDeduction(10_000_000), 1_950_000); // 上限195万
  });

  it('社会保険料の概算は40歳以上で介護保険料分だけ高く算出される', () => {
    assert.equal(calcApproxSocialInsurance(0, false), 0);
    const under40 = calcApproxSocialInsurance(5_500_000, false);
    const over40 = calcApproxSocialInsurance(5_500_000, true);
    assert.equal(under40, Math.round(5_500_000 * 0.146));
    assert.equal(over40, Math.round(5_500_000 * 0.154));
    assert.ok(over40 > under40);
  });
});

describe('令和8年分 基礎控除・178万円の壁・累進所得税', () => {
  it('「178万円の壁」：給与収入178万円・社保0円では所得税が0円になる', () => {
    const res178 = runTaxSimulation(
      makeInput({
        annualSalary: 1_780_000,
        socialInsuranceMode: 'manual',
        manualSocialInsurance: 0,
      })
    );
    assert.equal(res178.salaryDeduction, 740_000);
    assert.equal(res178.totalIncome, 1_040_000);
    assert.equal(res178.basicDeductionIT, 1_040_000);
    assert.equal(res178.taxableIncomeIT, 0);
    assert.equal(res178.incomeTaxFinal, 0);

    // 179万円になると課税所得1万円が発生し所得税が課される
    const res179 = runTaxSimulation(
      makeInput({
        annualSalary: 1_790_000,
        socialInsuranceMode: 'manual',
        manualSocialInsurance: 0,
      })
    );
    assert.equal(res179.taxableIncomeIT, 10_000);
    assert.equal(res179.incomeTaxFinal, Math.floor(10_000 * 0.05 * 1.021)); // 510円
  });

  it('合計所得金額に応じた令和8年分 基礎控除段階が正しく適用される', () => {
    const cases = [
      { salary: 2_000_000, expectedBasicIT: 1_040_000 }, // 所得126万 <= 132万
      { salary: 4_000_000, expectedBasicIT: 880_000 }, // 所得276万 <= 336万
      { salary: 6_000_000, expectedBasicIT: 680_000 }, // 所得436万 <= 489万
      { salary: 8_000_000, expectedBasicIT: 670_000 }, // 所得610万 <= 655万
      { salary: 10_000_000, expectedBasicIT: 620_000 }, // 所得805万 <= 2350万
    ];

    for (const c of cases) {
      const res = runTaxSimulation(makeInput({ annualSalary: c.salary }));
      assert.equal(res.basicDeductionIT, c.expectedBasicIT);
      assert.equal(res.basicDeductionRT, 430_000); // 住民税基礎控除は43万円据え置き
    }
  });

  it('年収600万円（手入力社保87.6万円・他控除なし）の手計算結果と一致する', () => {
    const res = runTaxSimulation(
      makeInput({
        annualSalary: 6_000_000,
        socialInsuranceMode: 'manual',
        manualSocialInsurance: 876_000,
      })
    );
    // 給与所得: 6,000,000 - 1,640,000 = 4,360,000
    assert.equal(res.totalIncome, 4_360_000);
    // 課税所得(所得税): 4,360,000 - 876,000 - 680,000 = 2,804,000
    assert.equal(res.taxableIncomeIT, 2_804_000);
    // 所得税(10% - 97,500) * 1.021 = 182,900 * 1.021 = 186,740
    assert.equal(res.incomeTaxFinal, 186_740);
    // 課税所得(住民税): 4,360,000 - 876,000 - 430,000 = 3,054,000
    assert.equal(res.taxableIncomeRT, 3_054_000);
    // 住民税所得割: 305,400 - 調整控除2,500 = 302,900; 均等割+森林環境税6,000 -> 308,900
    assert.equal(res.residentTaxFinal, 308_900);
    assert.equal(res.taxSavingsTotal, 0);
  });
});

describe('配偶者控除・扶養控除・特定親族特別控除（令和8年改正）', () => {
  it('配偶者控除の所得要件が62万円（給与収入136万円）以下に引き上げられている', () => {
    const taxpayerIncome = 4_060_000; // 年収550万相当（900万以下区分）

    const at136 = calcSpouseDeduction(
      taxpayerIncome,
      makeInput({ hasSpouse: true, spouseIncome: 1_360_000 })
    );
    assert.equal(at136.typeLabel, '配偶者控除');
    assert.equal(at136.it, 380_000);
    assert.equal(at136.rt, 330_000);

    const at169 = calcSpouseDeduction(
      taxpayerIncome,
      makeInput({ hasSpouse: true, spouseIncome: 1_690_000 })
    );
    assert.equal(at169.typeLabel, '配偶者特別控除');
    assert.equal(at169.it, 380_000);
    assert.equal(at169.rt, 330_000);

    const at170 = calcSpouseDeduction(
      taxpayerIncome,
      makeInput({ hasSpouse: true, spouseIncome: 1_700_000 })
    );
    assert.equal(at170.it, 360_000);
    assert.equal(at170.rt, 330_000);

    const at207 = calcSpouseDeduction(
      taxpayerIncome,
      makeInput({ hasSpouse: true, spouseIncome: 2_070_000 })
    );
    assert.equal(at207.it, 30_000);
    assert.equal(at207.rt, 30_000);

    const overLimit = calcSpouseDeduction(
      taxpayerIncome,
      makeInput({ hasSpouse: true, spouseIncome: 2_080_000 })
    );
    assert.equal(overLimit.it, 0);
    assert.equal(overLimit.rt, 0);
  });

  it('令和8年新設：特定親族特別控除（19〜22歳）の段階控除が正しく動作する', () => {
    // 給与155万 -> 所得81万 (<= 85万): IT 63万 / RT 45万
    const tierMax = calcSpecificRelativeSpecialDeduction(
      makeInput({ specificRelativeCount: 1, specificRelativeAvgSalary: 1_550_000 })
    );
    assert.equal(tierMax.it, 630_000);
    assert.equal(tierMax.rt, 450_000);

    // 給与165万 -> 所得91万 (<= 95万): IT 51万 / RT 45万
    const tierMid = calcSpecificRelativeSpecialDeduction(
      makeInput({ specificRelativeCount: 1, specificRelativeAvgSalary: 1_650_000 })
    );
    assert.equal(tierMid.it, 510_000);
    assert.equal(tierMid.rt, 450_000);

    // 給与195万 -> 所得121万 (<= 123万): IT 3万 / RT 3万
    const tierMin = calcSpecificRelativeSpecialDeduction(
      makeInput({ specificRelativeCount: 1, specificRelativeAvgSalary: 1_950_000 })
    );
    assert.equal(tierMin.it, 30_000);
    assert.equal(tierMin.rt, 30_000);

    // 給与198万 -> 所得124万 (> 123万): 0円
    const outOfRange = calcSpecificRelativeSpecialDeduction(
      makeInput({ specificRelativeCount: 1, specificRelativeAvgSalary: 1_980_000 })
    );
    assert.equal(outOfRange.it, 0);
    assert.equal(outOfRange.rt, 0);
  });
});

describe('子育て世帯の生命保険料控除特例・住宅ローン控除・iDeCo', () => {
  it('23歳未満の扶養親族がいる場合、新契約の一般生命保険料控除上限が4万円→6万円になる', () => {
    const insInput = makeInput({ lifeInsuranceGeneralNew: 90_000 });
    const standard = calcLifeInsuranceDeduction(insInput, false);
    const withChild = calcLifeInsuranceDeduction(insInput, true);

    assert.equal(standard.it, 40_000);
    assert.equal(withChild.it, 60_000);
    assert.equal(standard.rt, 28_000);
    assert.equal(withChild.rt, 28_000); // 住民税側は2.8万円のまま

    // 全体上限12万円のキャップ確認
    const maxAll = calcLifeInsuranceDeduction(
      makeInput({
        lifeInsuranceGeneralNew: 100_000,
        lifeInsuranceMedical: 100_000,
        lifeInsurancePensionNew: 100_000,
      }),
      true
    );
    assert.equal(maxAll.it, 120_000);
    assert.equal(maxAll.rt, 70_000);
  });

  it('住宅ローン控除は年末残高×0.7%で計算され、所得税で引ききれない分は住民税から控除される', () => {
    // 年収500万、住宅ローン残高4,000万円（ZEH・子育て世帯上限4,500万）-> 年間控除枠28万円
    const cap = calcHousingCreditCap(
      makeInput({
        hasHousingLoan: true,
        housingLoanBalance: 40_000_000,
        housingCategory: 'zeh',
        isChildCareOrYoungCouple: true,
      }),
      3_560_000
    );
    assert.equal(cap, 280_000);

    const withoutLoan = runTaxSimulation(makeInput({ annualSalary: 5_000_000 }));
    const withLoan = runTaxSimulation(
      makeInput({
        annualSalary: 5_000_000,
        dependentsUnder16: 1,
        hasHousingLoan: true,
        housingLoanBalance: 40_000_000,
        housingCategory: 'zeh',
        isChildCareOrYoungCouple: true,
      })
    );

    // 所得税は0円まで引き切られ、残りが住民税から控除される
    assert.equal(withLoan.incomeTaxFinal, 0);
    assert.ok(withLoan.residentTaxFinal < withoutLoan.residentTaxFinal);
    assert.ok(withLoan.taxSavingsTotal > withoutLoan.incomeTaxFinal);
  });

  it('iDeCo年間24万円の掛金は課税所得を24万円減らし、節税効果が正の値で算出される', () => {
    const base = runTaxSimulation(makeInput({ annualSalary: 6_000_000 }));
    const withIdeco = runTaxSimulation(
      makeInput({ annualSalary: 6_000_000, idecoAnnual: 240_000 })
    );

    assert.equal(base.taxableIncomeIT - withIdeco.taxableIncomeIT, 240_000);
    assert.equal(base.taxableIncomeRT - withIdeco.taxableIncomeRT, 240_000);
    // 限界所得税率10%(+復興税10.21%) + 住民税10% => 240,000 * 20.21% ≈ 48,504円前後
    assert.ok(withIdeco.taxSavingsTotal >= 48_000 && withIdeco.taxSavingsTotal <= 49_000);
  });
});

describe('ふるさと納税可能額シミュレーションの妥当性', () => {
  it('算出された上限額以内の寄附なら自己負担は約2,000円に収まり、大きく超えると自己負担が増える', () => {
    const res = runTaxSimulation(makeInput({ annualSalary: 6_000_000 }));
    assert.ok(res.furusatoLimit >= 70_000 && res.furusatoLimit <= 85_000);

    const atLimit = runTaxSimulation(
      makeInput({
        annualSalary: 6_000_000,
        plannedFurusatoAmount: res.furusatoLimit,
      })
    );
    assert.equal(atLimit.plannedFurusatoEffect.isWithinLimit, true);
    assert.ok(atLimit.plannedFurusatoEffect.netSelfBurden <= 2_500);

    const overLimit = runTaxSimulation(
      makeInput({
        annualSalary: 6_000_000,
        plannedFurusatoAmount: res.furusatoLimit + 30_000,
      })
    );
    assert.equal(overLimit.plannedFurusatoEffect.isWithinLimit, false);
    assert.ok(overLimit.plannedFurusatoEffect.netSelfBurden > 10_000);
  });
});

describe('プリセット・ゼロリセット・月収×12＋賞与整合性', () => {
  it('すべてのプリセットで月収×12＋賞与×回数が年収と一致し、異常値が出ない', () => {
    for (const preset of PRESET_PROFILES) {
      assert.equal(
        preset.input.monthlySalary * 12 +
          preset.input.bonusPerTime * preset.input.bonusCountPerYear,
        preset.input.annualSalary
      );
      const res = runTaxSimulation(preset.input);
      assert.ok(Number.isFinite(res.taxSavingsTotal) && res.taxSavingsTotal > 0);
      assert.ok(Number.isFinite(res.furusatoLimit) && res.furusatoLimit > 0);
      assert.ok(res.estimatedTakeHome > 0 && res.estimatedTakeHome < res.grossSalary);
    }
  });

  it('すべてクリア状態（年収0円）で税額・節税額・ふるさと納税上限がすべて0円になる', () => {
    const res = runTaxSimulation(BLANK_RESET_INPUT);
    assert.equal(res.grossSalary, 0);
    assert.equal(res.incomeTaxFinal, 0);
    assert.equal(res.residentTaxFinal, 0);
    assert.equal(res.taxSavingsTotal, 0);
    assert.equal(res.furusatoLimit, 0);
  });
});
