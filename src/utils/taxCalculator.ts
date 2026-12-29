import {
  TAX_LAW_FY2026,
  type BasicDeductionTier,
  type SimulationInput,
} from '../data/taxRules2026';

export interface DeductionContributionItem {
  id: string;
  label: string;
  incomeTaxDeduction: number; // 所得控除額（または税額控除額）
  residentTaxDeduction: number;
  taxSavedTotal: number; // 所得税＋住民税の節税寄与額
  isTaxCredit?: boolean;
  note?: string;
}

export interface SimulationResult {
  // 基本所得
  grossSalary: number;
  salaryDeduction: number;
  incomeAdjustmentDeduction: number;
  totalIncome: number; // 合計所得金額（給与所得）
  socialInsurance: number;

  // 基礎控除
  basicDeductionIT: number;
  basicDeductionRT: number;

  // 23歳未満扶養親族の有無（令和8年 生命保険料控除特例・所得金額調整控除判定用）
  hasDependentUnder23: boolean;

  // 最終税額（各種控除適用後）
  taxableIncomeIT: number;
  taxableIncomeRT: number;
  marginalIncomeTaxRate: number;
  incomeTaxFinal: number;
  residentTaxFinal: number;
  totalTaxFinal: number;

  // 比較基準（年末調整の申告控除＝社会保険・基礎控除以外の各種控除を入れなかった場合の税額）
  incomeTaxWithoutDeclared: number;
  residentTaxWithoutDeclared: number;
  totalTaxWithoutDeclared: number;

  // 節税効果（申告控除による年間節税額）
  taxSavingsIncomeTax: number;
  taxSavingsResidentTax: number;
  taxSavingsTotal: number; // 画面上部の「節税効果👛」

  // 令和8年税制改正（基礎控除・給与所得控除拡大）による減税目安（対 旧基準48万/55万比較）
  reform2026BenefitIT: number;

  // ふるさと納税可能額
  furusatoLimit: number; // 画面上部の「ふるさと納税可能額🐮」
  furusatoSafeLimit: number; // 90%安全目安
  plannedFurusatoEffect: {
    donation: number;
    taxReductionIT: number;
    taxReductionRT: number;
    netSelfBurden: number;
    isWithinLimit: boolean;
  };

  // 控除別の内訳と節税寄与額
  contributions: DeductionContributionItem[];

  // 手取り概算
  estimatedTakeHome: number;
}

export function calcSalaryDeduction(salary: number): number {
  if (salary <= 0) return 0;
  for (const bracket of TAX_LAW_FY2026.salaryDeductionBrackets) {
    if (salary <= bracket.maxSalary) {
      const val =
        bracket.rate === 0
          ? bracket.fixed
          : Math.floor(salary * bracket.rate + bracket.fixed);
      return Math.min(salary, val);
    }
  }
  return 1_950_000;
}

export function calcApproxSocialInsurance(salary: number, isOver40: boolean): number {
  if (salary <= 0) return 0;
  const baseRate = isOver40
    ? TAX_LAW_FY2026.socialInsuranceApproxRates.over40
    : TAX_LAW_FY2026.socialInsuranceApproxRates.under40;
  // 厚生年金標準報酬月額上限(65万/月)等により高収入帯では実効率が逓減する簡易補正
  if (salary <= 7_800_000) {
    return Math.round(salary * baseRate);
  }
  const basePart = 7_800_000 * baseRate;
  const upperSalary = salary - 7_800_000;
  // 健康保険＋雇用保険中心の約5.6%〜6.2%へ逓減
  const upperRate = isOver40 ? 0.062 : 0.056;
  return Math.round(basePart + upperSalary * upperRate);
}

function lookupBasicDeduction(totalIncome: number, tiers: BasicDeductionTier[]): number {
  for (const tier of tiers) {
    if (totalIncome <= tier.maxTotalIncome) {
      return tier.amount;
    }
  }
  return 0;
}

function getIncomeTaxBracket(taxable: number): { rate: number; deduction: number } {
  if (taxable <= 0) return { rate: 0, deduction: 0 };
  for (const b of TAX_LAW_FY2026.incomeTaxBrackets) {
    if (taxable <= b.maxTaxable) {
      return { rate: b.rate, deduction: b.deduction };
    }
  }
  return { rate: 0.45, deduction: 4_796_000 };
}

function calcIncomeTaxBeforeCredit(taxableRounded: number): { tax: number; rate: number } {
  if (taxableRounded <= 0) return { tax: 0, rate: 0 };
  const bracket = getIncomeTaxBracket(taxableRounded);
  const tax = Math.max(0, Math.floor(taxableRounded * bracket.rate - bracket.deduction));
  return { tax, rate: bracket.rate };
}

export function calcLifeInsuranceDeduction(input: SimulationInput, hasUnder23: boolean): {
  it: number;
  rt: number;
} {
  // 新契約 計算式（所得税）
  const calcNewIT = (paid: number, maxCap: number): number => {
    if (paid <= 0) return 0;
    if (paid <= 20_000) return paid;
    if (paid <= 40_000) return Math.ceil(paid / 2 + 10_000);
    if (maxCap === 60_000) {
      if (paid <= 80_000) return Math.ceil(paid / 4 + 20_000);
      return 60_000;
    }
    if (paid <= 80_000) return Math.ceil(paid / 4 + 20_000);
    return 40_000;
  };

  // 旧契約 計算式（所得税）
  const calcOldIT = (paid: number): number => {
    if (paid <= 0) return 0;
    if (paid <= 25_000) return paid;
    if (paid <= 50_000) return Math.ceil(paid / 2 + 12_500);
    if (paid <= 100_000) return Math.ceil(paid / 4 + 25_000);
    return 50_000;
  };

  // 新契約 計算式（住民税）
  const calcNewRT = (paid: number): number => {
    if (paid <= 0) return 0;
    if (paid <= 12_000) return paid;
    if (paid <= 32_000) return Math.ceil(paid / 2 + 6_000);
    if (paid <= 56_000) return Math.ceil(paid / 4 + 14_000);
    return 28_000;
  };

  // 旧契約 計算式（住民税）
  const calcOldRT = (paid: number): number => {
    if (paid <= 0) return 0;
    if (paid <= 15_000) return paid;
    if (paid <= 40_000) return Math.ceil(paid / 2 + 7_500);
    if (paid <= 70_000) return Math.ceil(paid / 4 + 17_500);
    return 35_000;
  };

  // 一般生命保険（令和8年：23歳未満扶養ありなら新契約上限6万円）
  const genNewCapIT = hasUnder23
    ? TAX_LAW_FY2026.lifeInsurance.incomeTaxGeneralChildCareMax
    : TAX_LAW_FY2026.lifeInsurance.incomeTaxGeneralStandardMax;

  const genNewIT = calcNewIT(input.lifeInsuranceGeneralNew, genNewCapIT);
  const genOldIT = calcOldIT(input.lifeInsuranceGeneralOld);
  const genBothIT =
    input.lifeInsuranceGeneralNew > 0 && input.lifeInsuranceGeneralOld > 0
      ? Math.max(genOldIT, Math.min(genNewCapIT, genNewIT + genOldIT))
      : genNewIT + genOldIT;

  const medIT = calcNewIT(input.lifeInsuranceMedical, 40_000);

  const penNewIT = calcNewIT(input.lifeInsurancePensionNew, 40_000);
  const penOldIT = calcOldIT(input.lifeInsurancePensionOld);
  const penBothIT =
    input.lifeInsurancePensionNew > 0 && input.lifeInsurancePensionOld > 0
      ? Math.max(penOldIT, Math.min(40_000, penNewIT + penOldIT))
      : penNewIT + penOldIT;

  const totalIT = Math.min(
    TAX_LAW_FY2026.lifeInsurance.incomeTaxTotalMax,
    genBothIT + medIT + penBothIT
  );

  // 住民税側
  const genNewRT = calcNewRT(input.lifeInsuranceGeneralNew);
  const genOldRT = calcOldRT(input.lifeInsuranceGeneralOld);
  const genBothRT =
    input.lifeInsuranceGeneralNew > 0 && input.lifeInsuranceGeneralOld > 0
      ? Math.max(genOldRT, Math.min(28_000, genNewRT + genOldRT))
      : genNewRT + genOldRT;

  const medRT = calcNewRT(input.lifeInsuranceMedical);

  const penNewRT = calcNewRT(input.lifeInsurancePensionNew);
  const penOldRT = calcOldRT(input.lifeInsurancePensionOld);
  const penBothRT =
    input.lifeInsurancePensionNew > 0 && input.lifeInsurancePensionOld > 0
      ? Math.max(penOldRT, Math.min(28_000, penNewRT + penOldRT))
      : penNewRT + penOldRT;

  const totalRT = Math.min(
    TAX_LAW_FY2026.lifeInsurance.residentTaxTotalMax,
    genBothRT + medRT + penBothRT
  );

  return { it: totalIT, rt: totalRT };
}

export function calcSpouseDeduction(
  taxpayerTotalIncome: number,
  input: SimulationInput
): { it: number; rt: number; typeLabel: string } {
  if (!input.hasSpouse || taxpayerTotalIncome > 10_000_000) {
    return { it: 0, rt: 0, typeLabel: 'なし' };
  }

  const tierIdx = taxpayerTotalIncome <= 9_000_000 ? 0 : taxpayerTotalIncome <= 9_500_000 ? 1 : 2;
  const spouseTotalIncome = Math.max(
    0,
    input.spouseIncome - calcSalaryDeduction(input.spouseIncome)
  );

  if (spouseTotalIncome <= TAX_LAW_FY2026.dependentMaxTotalIncome) {
    const it = input.isSpouseElderly
      ? TAX_LAW_FY2026.spouseDeduction.elderlyIncomeTax[tierIdx]
      : TAX_LAW_FY2026.spouseDeduction.generalIncomeTax[tierIdx];
    const rt = input.isSpouseElderly
      ? TAX_LAW_FY2026.spouseDeduction.elderlyResidentTax[tierIdx]
      : TAX_LAW_FY2026.spouseDeduction.generalResidentTax[tierIdx];
    return { it, rt, typeLabel: '配偶者控除' };
  }

  for (const tier of TAX_LAW_FY2026.spouseSpecialTiers) {
    if (spouseTotalIncome <= tier.maxSpouseIncome) {
      return {
        it: tier.incomeTaxAmounts[tierIdx],
        rt: tier.residentTaxAmounts[tierIdx],
        typeLabel: '配偶者特別控除',
      };
    }
  }

  return { it: 0, rt: 0, typeLabel: '所得上限超過' };
}

export function calcSpecificRelativeSpecialDeduction(input: SimulationInput): { it: number; rt: number } {
  if (input.specificRelativeCount <= 0) return { it: 0, rt: 0 };
  const relIncome = Math.max(
    0,
    input.specificRelativeAvgSalary - calcSalaryDeduction(input.specificRelativeAvgSalary)
  );
  if (relIncome <= TAX_LAW_FY2026.dependentMaxTotalIncome) {
    // 62万以下なら通常の特定扶養控除相当
    return {
      it: TAX_LAW_FY2026.dependentDeductionAmounts.specific.incomeTax * input.specificRelativeCount,
      rt: TAX_LAW_FY2026.dependentDeductionAmounts.specific.residentTax * input.specificRelativeCount,
    };
  }
  for (const tier of TAX_LAW_FY2026.specificRelativeSpecialTiers) {
    if (relIncome <= tier.maxRelativeIncome) {
      return {
        it: tier.incomeTaxAmount * input.specificRelativeCount,
        rt: tier.residentTaxAmount * input.specificRelativeCount,
      };
    }
  }
  return { it: 0, rt: 0 };
}

export function calcHousingCreditCap(input: SimulationInput, totalIncome: number): number {
  if (!input.hasHousingLoan || totalIncome > TAX_LAW_FY2026.housingLoan.incomeLimit) {
    return 0;
  }
  if (input.housingLoanInputMode === 'direct') {
    return Math.max(0, input.directHousingCredit);
  }
  const cat =
    TAX_LAW_FY2026.housingLoan.categories.find((c) => c.id === input.housingCategory) ??
    TAX_LAW_FY2026.housingLoan.categories[0];
  const balanceCap = input.isChildCareOrYoungCouple ? cat.childCareCap : cat.standardCap;
  const eligibleBalance = Math.min(Math.max(0, input.housingLoanBalance), balanceCap);
  return Math.floor(eligibleBalance * cat.rate);
}

interface CoreTaxOutcome {
  taxableIT: number;
  taxableRT: number;
  marginalRate: number;
  incomeTax: number;
  residentTaxIncomePart: number;
  residentTaxTotal: number;
  housingUsedIT: number;
  housingUsedRT: number;
}

function computeTaxesFromDeductions(params: {
  totalIncome: number;
  socialInsurance: number;
  basicIT: number;
  basicRT: number;
  otherDeductionsIT: number;
  otherDeductionsRT: number;
  humanDiffForAdjustment: number;
  housingCreditMax: number;
  furusatoDonation?: number;
}): CoreTaxOutcome {
  const {
    totalIncome,
    socialInsurance,
    basicIT,
    basicRT,
    otherDeductionsIT,
    otherDeductionsRT,
    humanDiffForAdjustment,
    housingCreditMax,
    furusatoDonation = 0,
  } = params;

  const furusatoITDeduction =
    furusatoDonation > TAX_LAW_FY2026.furusatoSelfBurden
      ? Math.min(totalIncome * 0.4, furusatoDonation - TAX_LAW_FY2026.furusatoSelfBurden)
      : 0;

  const rawTaxableIT = Math.max(
    0,
    totalIncome - socialInsurance - basicIT - otherDeductionsIT - furusatoITDeduction
  );
  const taxableIT = Math.floor(rawTaxableIT / 1000) * 1000;

  const { tax: baseIT, rate: marginalRate } = calcIncomeTaxBeforeCredit(taxableIT);
  const housingUsedIT = Math.min(baseIT, housingCreditMax);
  const afterHousingIT = Math.max(0, baseIT - housingUsedIT);
  const incomeTax = Math.floor(afterHousingIT * TAX_LAW_FY2026.reconstructionTaxRate);

  const rawTaxableRT = Math.max(0, totalIncome - socialInsurance - basicRT - otherDeductionsRT);
  const taxableRT = Math.floor(rawTaxableRT / 1000) * 1000;

  const baseRTIncomePart = Math.floor(taxableRT * TAX_LAW_FY2026.residentTaxIncomeRate);

  // 住民税の調整控除（人的控除の差額に基づく減額）
  let adjustmentCredit = 0;
  if (taxableRT > 0 && humanDiffForAdjustment > 0) {
    if (taxableRT <= 2_000_000) {
      adjustmentCredit = Math.floor(
        Math.min(humanDiffForAdjustment, taxableRT) * 0.05
      );
    } else {
      adjustmentCredit = Math.floor(
        Math.max(50_000, humanDiffForAdjustment - (taxableRT - 2_000_000)) * 0.05
      );
    }
  }

  const afterAdjRTIncomePart = Math.max(0, baseRTIncomePart - adjustmentCredit);

  // 住宅ローン控除の住民税引き継ぎ分
  const remainingHousing = Math.max(0, housingCreditMax - housingUsedIT);
  const housingRTCap = Math.min(
    TAX_LAW_FY2026.housingLoan.residentTaxMaxCap,
    Math.floor(taxableIT * TAX_LAW_FY2026.housingLoan.residentTaxCapRate)
  );
  const housingUsedRT = Math.min(afterAdjRTIncomePart, remainingHousing, housingRTCap);
  const rtAfterHousing = Math.max(0, afterAdjRTIncomePart - housingUsedRT);

  // ふるさと納税 住民税控除（基本分10% + 特例分）
  let furusatoRTBasic = 0;
  let furusatoRTSpecial = 0;
  if (furusatoDonation > TAX_LAW_FY2026.furusatoSelfBurden && rtAfterHousing > 0) {
    const dMinus2000 = furusatoDonation - TAX_LAW_FY2026.furusatoSelfBurden;
    furusatoRTBasic = Math.floor(
      Math.min(totalIncome * 0.3, dMinus2000) * 0.1
    );
    // 特例分は (寄附額 - 2,000) * (90% - 所得税率 * 1.021) 、ただし住民税所得割額の20%上限
    // 所得税がかからない場合は0%
    const effectiveITRate = baseIT > 0 ? marginalRate * TAX_LAW_FY2026.reconstructionTaxRate : 0;
    const rawSpecial = Math.floor(dMinus2000 * Math.max(0, 0.9 - effectiveITRate));
    const specialMaxCap = Math.floor(rtAfterHousing * 0.2);
    furusatoRTSpecial = Math.min(rawSpecial, specialMaxCap);
  }

  const residentTaxIncomePart = Math.max(
    0,
    rtAfterHousing - furusatoRTBasic - furusatoRTSpecial
  );

  // 均等割 + 森林環境税（所得割が0かつ非課税水準の場合は0になる簡易判定）
  const perCapita =
    totalIncome <= 450_000
      ? 0
      : TAX_LAW_FY2026.residentTaxPerCapita + TAX_LAW_FY2026.forestEnvironmentTax;

  const residentTaxTotal = residentTaxIncomePart + perCapita;

  return {
    taxableIT,
    taxableRT,
    marginalRate,
    incomeTax,
    residentTaxIncomePart,
    residentTaxTotal,
    housingUsedIT,
    housingUsedRT,
  };
}

export function runTaxSimulation(input: SimulationInput): SimulationResult {
  const grossSalary = Math.max(0, input.annualSalary);
  const salaryDeduction = calcSalaryDeduction(grossSalary);

  // 23歳未満の扶養親族の有無（年少扶養・一般の16〜18歳または特定扶養・特定親族がいる場合）
  const hasDependentUnder23 =
    input.dependentsUnder16 > 0 ||
    input.dependentsSpecific > 0 ||
    input.specificRelativeCount > 0 ||
    input.dependentsGeneral > 0; // 16-18歳を含む可能性

  // 所得金額調整控除（給与850万超で23歳未満扶養親族または特別障害者あり）
  let incomeAdjustmentDeduction = 0;
  if (
    grossSalary > TAX_LAW_FY2026.incomeAdjustment.thresholdSalary &&
    (hasDependentUnder23 || input.disabilitySpecialCount > 0)
  ) {
    const capped = Math.min(grossSalary, TAX_LAW_FY2026.incomeAdjustment.maxTargetSalary);
    incomeAdjustmentDeduction = Math.floor(
      (capped - TAX_LAW_FY2026.incomeAdjustment.thresholdSalary) *
        TAX_LAW_FY2026.incomeAdjustment.rate
    );
  }

  const totalIncome = Math.max(0, grossSalary - salaryDeduction - incomeAdjustmentDeduction);

  const socialInsurance =
    input.socialInsuranceMode === 'auto'
      ? calcApproxSocialInsurance(grossSalary, input.isOver40)
      : Math.max(0, input.manualSocialInsurance);

  const basicDeductionIT = lookupBasicDeduction(totalIncome, TAX_LAW_FY2026.incomeTaxBasicDeduction);
  const basicDeductionRT = lookupBasicDeduction(totalIncome, TAX_LAW_FY2026.residentTaxBasicDeduction);

  // 各種控除
  const spouse = calcSpouseDeduction(totalIncome, input);
  const specRel = calcSpecificRelativeSpecialDeduction(input);

  const depGeneralIT = input.dependentsGeneral * TAX_LAW_FY2026.dependentDeductionAmounts.general.incomeTax;
  const depGeneralRT = input.dependentsGeneral * TAX_LAW_FY2026.dependentDeductionAmounts.general.residentTax;
  const depSpecificIT = input.dependentsSpecific * TAX_LAW_FY2026.dependentDeductionAmounts.specific.incomeTax;
  const depSpecificRT = input.dependentsSpecific * TAX_LAW_FY2026.dependentDeductionAmounts.specific.residentTax;
  const depElderlyLiveIT =
    input.dependentsElderlyLivingTogether *
    TAX_LAW_FY2026.dependentDeductionAmounts.elderlyLivingTogether.incomeTax;
  const depElderlyLiveRT =
    input.dependentsElderlyLivingTogether *
    TAX_LAW_FY2026.dependentDeductionAmounts.elderlyLivingTogether.residentTax;
  const depElderlyOtherIT =
    input.dependentsElderlyOther * TAX_LAW_FY2026.dependentDeductionAmounts.elderlyOther.incomeTax;
  const depElderlyOtherRT =
    input.dependentsElderlyOther * TAX_LAW_FY2026.dependentDeductionAmounts.elderlyOther.residentTax;

  const dependentTotalIT =
    depGeneralIT + depSpecificIT + depElderlyLiveIT + depElderlyOtherIT + specRel.it;
  const dependentTotalRT =
    depGeneralRT + depSpecificRT + depElderlyLiveRT + depElderlyOtherRT + specRel.rt;

  const otherPersonalIT =
    (input.isSingleParent ? TAX_LAW_FY2026.otherPersonalDeductions.singleParent.incomeTax : 0) +
    (!input.isSingleParent && input.isWidow ? TAX_LAW_FY2026.otherPersonalDeductions.widow.incomeTax : 0) +
    (input.isWorkingStudent ? TAX_LAW_FY2026.otherPersonalDeductions.workingStudent.incomeTax : 0) +
    input.disabilityGeneralCount * TAX_LAW_FY2026.otherPersonalDeductions.disabilityGeneral.incomeTax +
    input.disabilitySpecialCount * TAX_LAW_FY2026.otherPersonalDeductions.disabilitySpecial.incomeTax;

  const otherPersonalRT =
    (input.isSingleParent ? TAX_LAW_FY2026.otherPersonalDeductions.singleParent.residentTax : 0) +
    (!input.isSingleParent && input.isWidow ? TAX_LAW_FY2026.otherPersonalDeductions.widow.residentTax : 0) +
    (input.isWorkingStudent ? TAX_LAW_FY2026.otherPersonalDeductions.workingStudent.residentTax : 0) +
    input.disabilityGeneralCount * TAX_LAW_FY2026.otherPersonalDeductions.disabilityGeneral.residentTax +
    input.disabilitySpecialCount * TAX_LAW_FY2026.otherPersonalDeductions.disabilitySpecial.residentTax;

  const lifeIns = calcLifeInsuranceDeduction(input, hasDependentUnder23);
  const eqIT = Math.min(TAX_LAW_FY2026.earthquakeInsurance.incomeTaxMax, Math.max(0, input.earthquakeInsurance));
  const eqRT = Math.min(
    TAX_LAW_FY2026.earthquakeInsurance.residentTaxMax,
    Math.floor(Math.max(0, input.earthquakeInsurance) / 2)
  );
  const ideco = Math.max(0, input.idecoAnnual);
  const housingCreditMax = calcHousingCreditCap(input, totalIncome);

  const otherDeductionsIT =
    spouse.it + dependentTotalIT + otherPersonalIT + lifeIns.it + eqIT + ideco;
  const otherDeductionsRT =
    spouse.rt + dependentTotalRT + otherPersonalRT + lifeIns.rt + eqRT + ideco;

  // 調整控除用の人的控除差額（基礎控除の改正分は調整控除対象差額として概算5万円ベース＋扶養配偶者差額）
  const humanDiffForAdjustment =
    50_000 +
    Math.max(0, spouse.it - spouse.rt) +
    Math.max(0, dependentTotalIT - dependentTotalRT) +
    Math.max(0, otherPersonalIT - otherPersonalRT);

  // 1. 控除適用後（現在の状態）
  const finalOutcome = computeTaxesFromDeductions({
    totalIncome,
    socialInsurance,
    basicIT: basicDeductionIT,
    basicRT: basicDeductionRT,
    otherDeductionsIT,
    otherDeductionsRT,
    humanDiffForAdjustment,
    housingCreditMax,
  });

  // 2. 比較基準（申告控除ゼロ：社会保険料＋基礎控除のみの場合）
  const baselineOutcome = computeTaxesFromDeductions({
    totalIncome,
    socialInsurance,
    basicIT: basicDeductionIT,
    basicRT: basicDeductionRT,
    otherDeductionsIT: 0,
    otherDeductionsRT: 0,
    humanDiffForAdjustment: 50_000,
    housingCreditMax: 0,
  });

  const taxSavingsIncomeTax = Math.max(0, baselineOutcome.incomeTax - finalOutcome.incomeTax);
  const taxSavingsResidentTax = Math.max(
    0,
    baselineOutcome.residentTaxTotal - finalOutcome.residentTaxTotal
  );
  const taxSavingsTotal = taxSavingsIncomeTax + taxSavingsResidentTax;

  // 令和8年改正メリット（旧基礎控除48万＆旧給与最低55万との比較目安）
  const oldSalaryDed =
    grossSalary <= 1_625_000
      ? Math.min(grossSalary, 550_000)
      : grossSalary <= 1_800_000
        ? Math.floor(grossSalary * 0.4 - 100_000)
        : grossSalary <= 3_600_000
          ? Math.floor(grossSalary * 0.3 + 80_000)
          : salaryDeduction;
  const oldTotalIncome = Math.max(0, grossSalary - oldSalaryDed - incomeAdjustmentDeduction);
  const oldTaxableIT =
    Math.floor(Math.max(0, oldTotalIncome - socialInsurance - 480_000 - otherDeductionsIT) / 1000) *
    1000;
  const oldITBase = Math.max(0, calcIncomeTaxBeforeCredit(oldTaxableIT).tax - housingCreditMax);
  const oldIT = Math.floor(oldITBase * TAX_LAW_FY2026.reconstructionTaxRate);
  const reform2026BenefitIT = Math.max(0, oldIT - finalOutcome.incomeTax);

  // 3. ふるさと納税可能額の厳密探索（自己負担が2,000円〜2,999円以内に収まる最大寄附額）
  let furusatoLimit = 0;
  if (finalOutcome.residentTaxIncomePart > 0 && totalIncome > 450_000) {
    let low = 2_000;
    let high = Math.max(10_000, Math.floor(grossSalary * 0.4));
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const simWithFurusato = computeTaxesFromDeductions({
        totalIncome,
        socialInsurance,
        basicIT: basicDeductionIT,
        basicRT: basicDeductionRT,
        otherDeductionsIT,
        otherDeductionsRT,
        humanDiffForAdjustment,
        housingCreditMax,
        furusatoDonation: mid,
      });
      const totalSaved =
        finalOutcome.incomeTax -
        simWithFurusato.incomeTax +
        (finalOutcome.residentTaxTotal - simWithFurusato.residentTaxTotal);
      const netBurden = mid - totalSaved;
      // 1,000円単位の端数丸め誤差を考慮し、実負担 <= 2,500円までを上限許容
      if (netBurden <= TAX_LAW_FY2026.furusatoSelfBurden + 500) {
        furusatoLimit = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    // 1,000円単位に丸め（切り捨て）
    furusatoLimit = Math.floor(furusatoLimit / 1_000) * 1_000;
    if (furusatoLimit < 3_000) furusatoLimit = 0;
  }

  const furusatoSafeLimit = Math.floor((furusatoLimit * 0.9) / 1_000) * 1_000;

  // 検討中の寄附額に対するシミュレーション
  const plannedDonation = Math.max(0, input.plannedFurusatoAmount);
  const simPlanned = computeTaxesFromDeductions({
    totalIncome,
    socialInsurance,
    basicIT: basicDeductionIT,
    basicRT: basicDeductionRT,
    otherDeductionsIT,
    otherDeductionsRT,
    humanDiffForAdjustment,
    housingCreditMax,
    furusatoDonation: plannedDonation,
  });
  const plannedITReduction = Math.max(0, finalOutcome.incomeTax - simPlanned.incomeTax);
  const plannedRTReduction = Math.max(
    0,
    finalOutcome.residentTaxTotal - simPlanned.residentTaxTotal
  );
  const plannedBurden = Math.max(0, plannedDonation - plannedITReduction - plannedRTReduction);

  // 4. 控除項目別の節税寄与額（限界削減効果の比較）
  const measureItemSaving = (override: Partial<Parameters<typeof computeTaxesFromDeductions>[0]>): number => {
    const withoutItem = computeTaxesFromDeductions({
      totalIncome,
      socialInsurance,
      basicIT: basicDeductionIT,
      basicRT: basicDeductionRT,
      otherDeductionsIT,
      otherDeductionsRT,
      humanDiffForAdjustment,
      housingCreditMax,
      ...override,
    });
    return Math.max(
      0,
      withoutItem.incomeTax +
        withoutItem.residentTaxTotal -
        (finalOutcome.incomeTax + finalOutcome.residentTaxTotal)
    );
  };

  const contributions: DeductionContributionItem[] = [
    {
      id: 'housing',
      label: '住宅ローン控除',
      incomeTaxDeduction: finalOutcome.housingUsedIT,
      residentTaxDeduction: finalOutcome.housingUsedRT,
      taxSavedTotal: measureItemSaving({ housingCreditMax: 0 }),
      isTaxCredit: true,
      note:
        finalOutcome.housingUsedRT > 0
          ? `所得税${finalOutcome.housingUsedIT.toLocaleString()}円＋住民税${finalOutcome.housingUsedRT.toLocaleString()}円`
          : housingCreditMax > 0
            ? '全額所得税から控除'
            : '適用なし',
    },
    {
      id: 'spouse',
      label: spouse.typeLabel === '配偶者特別控除' ? '配偶者特別控除' : '配偶者控除',
      incomeTaxDeduction: spouse.it,
      residentTaxDeduction: spouse.rt,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - spouse.it,
        otherDeductionsRT: otherDeductionsRT - spouse.rt,
      }),
      note: input.hasSpouse ? `配偶者年収 ${(input.spouseIncome / 10000).toFixed(0)}万円` : '対象外',
    },
    {
      id: 'dependents',
      label: '扶養・特定親族特別控除',
      incomeTaxDeduction: dependentTotalIT,
      residentTaxDeduction: dependentTotalRT,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - dependentTotalIT,
        otherDeductionsRT: otherDeductionsRT - dependentTotalRT,
      }),
      note:
        specRel.it > 0
          ? `特定親族特別控除含む（所得税${(specRel.it / 10000).toFixed(1)}万円）`
          : dependentTotalIT > 0
            ? '一般・特定・老人扶養'
            : input.dependentsUnder16 > 0
              ? '16歳未満は扶養控除0円（生命保険特例対象）'
              : '対象外',
    },
    {
      id: 'ideco',
      label: 'iDeCo・小規模企業共済等',
      incomeTaxDeduction: ideco,
      residentTaxDeduction: ideco,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - ideco,
        otherDeductionsRT: otherDeductionsRT - ideco,
      }),
      note: ideco > 0 ? '全額所得控除' : '設定なし',
    },
    {
      id: 'lifeInsurance',
      label: '生命保険料控除',
      incomeTaxDeduction: lifeIns.it,
      residentTaxDeduction: lifeIns.rt,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - lifeIns.it,
        otherDeductionsRT: otherDeductionsRT - lifeIns.rt,
      }),
      note: hasDependentUnder23 && lifeIns.it > 40_000 ? '23歳未満特例(一般上限6万)適用' : undefined,
    },
    {
      id: 'earthquake',
      label: '地震保険料控除',
      incomeTaxDeduction: eqIT,
      residentTaxDeduction: eqRT,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - eqIT,
        otherDeductionsRT: otherDeductionsRT - eqRT,
      }),
    },
    {
      id: 'otherPersonal',
      label: '障害者・ひとり親・寡婦・勤労学生',
      incomeTaxDeduction: otherPersonalIT,
      residentTaxDeduction: otherPersonalRT,
      taxSavedTotal: measureItemSaving({
        otherDeductionsIT: otherDeductionsIT - otherPersonalIT,
        otherDeductionsRT: otherDeductionsRT - otherPersonalRT,
      }),
    },
  ];

  const estimatedTakeHome = Math.max(
    0,
    grossSalary - socialInsurance - finalOutcome.incomeTax - finalOutcome.residentTaxTotal
  );

  return {
    grossSalary,
    salaryDeduction,
    incomeAdjustmentDeduction,
    totalIncome,
    socialInsurance,
    basicDeductionIT,
    basicDeductionRT,
    hasDependentUnder23,
    taxableIncomeIT: finalOutcome.taxableIT,
    taxableIncomeRT: finalOutcome.taxableRT,
    marginalIncomeTaxRate: finalOutcome.marginalRate,
    incomeTaxFinal: finalOutcome.incomeTax,
    residentTaxFinal: finalOutcome.residentTaxTotal,
    totalTaxFinal: finalOutcome.incomeTax + finalOutcome.residentTaxTotal,
    incomeTaxWithoutDeclared: baselineOutcome.incomeTax,
    residentTaxWithoutDeclared: baselineOutcome.residentTaxTotal,
    totalTaxWithoutDeclared: baselineOutcome.incomeTax + baselineOutcome.residentTaxTotal,
    taxSavingsIncomeTax,
    taxSavingsResidentTax,
    taxSavingsTotal,
    reform2026BenefitIT,
    furusatoLimit,
    furusatoSafeLimit,
    plannedFurusatoEffect: {
      donation: plannedDonation,
      taxReductionIT: plannedITReduction,
      taxReductionRT: plannedRTReduction,
      netSelfBurden: plannedBurden,
      isWithinLimit: plannedDonation <= furusatoLimit,
    },
    contributions,
    estimatedTakeHome,
  };
}
