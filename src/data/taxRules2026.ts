/**
 * 令和8年度（2026年分）税制改正準拠 データ・パラメータ定義ファイル
 *
 * 【設計方針】
 * 税率・控除テーブル・プリセット・用語解説などの可変データは本ファイルに集約し、
 * 計算ロジックやUIコンポーネントから分離（疎結合）しています。
 * 次年度以降の税制改正時は本ファイルの数値定義のみを更新してください。
 */

export interface TaxBracket {
  maxTaxable: number;
  rate: number;
  deduction: number;
}

export interface BasicDeductionTier {
  maxTotalIncome: number;
  amount: number;
  label: string;
}

export interface SpouseSpecialTier {
  maxSpouseIncome: number;
  // 本人合計所得: [900万以下, 950万以下, 1000万以下]
  incomeTaxAmounts: [number, number, number];
  residentTaxAmounts: [number, number, number];
}

export interface SpecificRelativeTier {
  maxRelativeIncome: number;
  incomeTaxAmount: number;
  residentTaxAmount: number;
}

export interface HousingLoanCategory {
  id: string;
  label: string;
  description: string;
  standardCap: number;
  childCareCap: number;
  rate: number;
}

export interface PresetProfile {
  id: string;
  name: string;
  summary: string;
  /* TODO: キャラクターアイコンや画像パスに差し替える場合はここに追加 */
  emoji: string;
  input: SimulationInput;
}

export type GlossaryCategory =
  | '基本の用語'
  | '税金の種類'
  | '各種控除'
  | '令和8年改正'
  | 'ふるさと納税';

export interface GlossaryItem {
  id: string;
  term: string;
  category: GlossaryCategory;
  position: string; // 税金計算上の位置づけ
  shortDesc: string;
  detail: string;
  confusionDiff?: string; // 混同しやすい用語との違い
}

export interface SimulationInput {
  // 1. 収入・社会保険
  salaryInputMode: 'annual' | 'monthly_bonus';
  annualSalary: number; // 給与収入（円）
  monthlySalary: number; // 月収（額面・円）
  bonusPerTime: number; // 賞与（1回あたり額面・円）
  bonusCountPerYear: number; // 年間の賞与回数
  isOver40: boolean; // 40歳以上（介護保険料対象）
  socialInsuranceMode: 'auto' | 'manual';
  manualSocialInsurance: number;

  // 2. 家族構成・人的控除
  hasSpouse: boolean;
  spouseIncome: number; // 配偶者の給与収入（円）
  isSpouseElderly: boolean; // 配偶者が70歳以上
  dependentsUnder16: number; // 16歳未満（年少扶養：控除0だが23歳未満特例対象）
  dependentsGeneral: number; // 一般扶養（16〜18歳、23〜69歳）
  dependentsSpecific: number; // 特定扶養（19〜22歳・所得62万以下）
  dependentsElderlyLivingTogether: number; // 老人扶養・同居
  dependentsElderlyOther: number; // 老人扶養・同居以外
  // 令和8年新設：特定親族特別控除（19〜22歳で給与収入136万超〜197万以下相当の子など）
  specificRelativeCount: number;
  specificRelativeAvgSalary: number; // 1人あたりの給与収入目安
  // その他人的控除
  isSingleParent: boolean; // ひとり親控除
  isWidow: boolean; // 寡婦控除
  isWorkingStudent: boolean; // 勤労学生控除
  disabilityGeneralCount: number; // 一般障害者（本人・扶養親族）
  disabilitySpecialCount: number; // 特別障害者

  // 3. 住宅ローン控除
  hasHousingLoan: boolean;
  housingLoanInputMode: 'balance' | 'direct';
  housingLoanBalance: number; // 年末残高（円）
  housingCategory: string;
  isChildCareOrYoungCouple: boolean; // 19歳未満の子あり or 夫婦どちらかが40歳未満
  directHousingCredit: number; // 直接入力時の控除額（円）

  // 4. 保険料・iDeCo
  lifeInsuranceGeneralNew: number; // 一般生命保険料（新契約・年額）
  lifeInsuranceGeneralOld: number; // 一般生命保険料（旧契約・年額）
  lifeInsuranceMedical: number; // 介護医療保険料（年額）
  lifeInsurancePensionNew: number; // 個人年金保険料（新契約・年額）
  lifeInsurancePensionOld: number; // 個人年金保険料（旧契約・年額）
  earthquakeInsurance: number; // 地震保険料（年額）
  idecoAnnual: number; // iDeCo・小規模企業共済等掛金（年額）

  // 5. ふるさと納税シミュレーション用
  plannedFurusatoAmount: number; // 検討中の寄附額
}

export const TAX_LAW_FY2026 = {
  fiscalYearLabel: '令和8年分（2026年分）',
  effectiveDateLabel: '令和8年12月施行・年末調整対応',
  reconstructionTaxRate: 1.021, // 復興特別所得税 (2.1%)
  residentTaxIncomeRate: 0.1, // 住民税所得割 10%
  residentTaxPerCapita: 5_000, // 住民税均等割（標準）+ 森林環境税1,000円相当込みで6,000円表記にも可
  forestEnvironmentTax: 1_000, // 森林環境税
  furusatoSelfBurden: 2_000, // ふるさと納税 自己負担額

  // 給与所得控除（令和8年・9年分：最低保障額74万円＝69万本則＋5万特例）
  salaryDeductionBrackets: [
    { maxSalary: 2_200_000, rate: 0, fixed: 740_000 },
    { maxSalary: 3_600_000, rate: 0.3, fixed: 80_000 },
    { maxSalary: 6_600_000, rate: 0.2, fixed: 440_000 },
    { maxSalary: 8_500_000, rate: 0.1, fixed: 1_100_000 },
    { maxSalary: Infinity, rate: 0, fixed: 1_950_000 },
  ],

  // 所得金額調整控除（給与850万超・23歳未満扶養親族または特別障害者等）
  incomeAdjustment: {
    thresholdSalary: 8_500_000,
    maxTargetSalary: 10_000_000,
    rate: 0.1,
  },

  // 所得税 基礎控除（令和8・9年分：合計所得金額別）
  incomeTaxBasicDeduction: [
    { maxTotalIncome: 1_320_000, amount: 1_040_000, label: '132万円以下（特例最大）' },
    { maxTotalIncome: 3_360_000, amount: 880_000, label: '132万円超〜336万円以下' },
    { maxTotalIncome: 4_890_000, amount: 680_000, label: '336万円超〜489万円以下' },
    { maxTotalIncome: 6_550_000, amount: 670_000, label: '489万円超〜655万円以下' },
    { maxTotalIncome: 23_500_000, amount: 620_000, label: '655万円超〜2,350万円以下' },
    { maxTotalIncome: 24_000_000, amount: 480_000, label: '2,350万円超〜2,400万円以下' },
    { maxTotalIncome: 24_500_000, amount: 320_000, label: '2,400万円超〜2,450万円以下' },
    { maxTotalIncome: 25_000_000, amount: 160_000, label: '2,450万円超〜2,500万円以下' },
    { maxTotalIncome: Infinity, amount: 0, label: '2,500万円超' },
  ] as BasicDeductionTier[],

  // 住民税 基礎控除（令和9年度課税も43万円据え置き）
  residentTaxBasicDeduction: [
    { maxTotalIncome: 24_000_000, amount: 430_000, label: '2,400万円以下' },
    { maxTotalIncome: 24_500_000, amount: 290_000, label: '2,450万円以下' },
    { maxTotalIncome: 25_000_000, amount: 150_000, label: '2,500万円以下' },
    { maxTotalIncome: Infinity, amount: 0, label: '2,500万円超' },
  ] as BasicDeductionTier[],

  // 旧制度参考値（令和7年分以前比較用：基礎控除48万・給与控除最低55万等の目安表示用）
  legacyComparison: {
    oldBasicDeduction: 480_000,
    oldSalaryMinDeduction: 550_000,
  },

  // 所得税率速算表
  incomeTaxBrackets: [
    { maxTaxable: 1_949_000, rate: 0.05, deduction: 0 },
    { maxTaxable: 3_299_000, rate: 0.1, deduction: 97_500 },
    { maxTaxable: 6_949_000, rate: 0.2, deduction: 427_500 },
    { maxTaxable: 8_999_000, rate: 0.23, deduction: 636_000 },
    { maxTaxable: 17_999_000, rate: 0.33, deduction: 1_536_000 },
    { maxTaxable: 39_999_000, rate: 0.4, deduction: 2_796_000 },
    { maxTaxable: Infinity, rate: 0.45, deduction: 4_796_000 },
  ] as TaxBracket[],

  // 配偶者・扶養親族の所得要件（令和8年分：58万→62万円に引き上げ）
  dependentMaxTotalIncome: 620_000,

  // 配偶者控除額 [本人900万以下, 950万以下, 1000万以下]
  spouseDeduction: {
    generalIncomeTax: [380_000, 260_000, 130_000] as [number, number, number],
    elderlyIncomeTax: [480_000, 320_000, 160_000] as [number, number, number],
    generalResidentTax: [330_000, 220_000, 110_000] as [number, number, number],
    elderlyResidentTax: [380_000, 260_000, 130_000] as [number, number, number],
  },

  // 配偶者特別控除（令和8年分：62万円超〜133万円以下）
  spouseSpecialTiers: [
    { maxSpouseIncome: 950_000, incomeTaxAmounts: [380_000, 260_000, 130_000], residentTaxAmounts: [330_000, 220_000, 110_000] },
    { maxSpouseIncome: 1_000_000, incomeTaxAmounts: [360_000, 240_000, 120_000], residentTaxAmounts: [330_000, 220_000, 110_000] },
    { maxSpouseIncome: 1_050_000, incomeTaxAmounts: [310_000, 210_000, 110_000], residentTaxAmounts: [310_000, 210_000, 110_000] },
    { maxSpouseIncome: 1_100_000, incomeTaxAmounts: [260_000, 180_000, 90_000], residentTaxAmounts: [260_000, 180_000, 90_000] },
    { maxSpouseIncome: 1_150_000, incomeTaxAmounts: [210_000, 140_000, 70_000], residentTaxAmounts: [210_000, 140_000, 70_000] },
    { maxSpouseIncome: 1_200_000, incomeTaxAmounts: [160_000, 110_000, 60_000], residentTaxAmounts: [160_000, 110_000, 60_000] },
    { maxSpouseIncome: 1_250_000, incomeTaxAmounts: [110_000, 80_000, 40_000], residentTaxAmounts: [110_000, 80_000, 40_000] },
    { maxSpouseIncome: 1_300_000, incomeTaxAmounts: [60_000, 40_000, 20_000], residentTaxAmounts: [60_000, 40_000, 20_000] },
    { maxSpouseIncome: 1_330_000, incomeTaxAmounts: [30_000, 20_000, 10_000], residentTaxAmounts: [30_000, 20_000, 10_000] },
  ] as SpouseSpecialTier[],

  // 扶養控除額（1人あたり）
  dependentDeductionAmounts: {
    general: { incomeTax: 380_000, residentTax: 330_000 },
    specific: { incomeTax: 630_000, residentTax: 450_000 },
    elderlyLivingTogether: { incomeTax: 580_000, residentTax: 450_000 },
    elderlyOther: { incomeTax: 480_000, residentTax: 380_000 },
  },

  // 令和8年新設：特定親族特別控除（19〜22歳、合計所得62万円超〜123万円以下）
  specificRelativeSpecialTiers: [
    { maxRelativeIncome: 850_000, incomeTaxAmount: 630_000, residentTaxAmount: 450_000 },
    { maxRelativeIncome: 900_000, incomeTaxAmount: 610_000, residentTaxAmount: 450_000 },
    { maxRelativeIncome: 950_000, incomeTaxAmount: 510_000, residentTaxAmount: 450_000 },
    { maxRelativeIncome: 1_000_000, incomeTaxAmount: 410_000, residentTaxAmount: 410_000 },
    { maxRelativeIncome: 1_050_000, incomeTaxAmount: 310_000, residentTaxAmount: 310_000 },
    { maxRelativeIncome: 1_100_000, incomeTaxAmount: 210_000, residentTaxAmount: 210_000 },
    { maxRelativeIncome: 1_150_000, incomeTaxAmount: 110_000, residentTaxAmount: 110_000 },
    { maxRelativeIncome: 1_200_000, incomeTaxAmount: 60_000, residentTaxAmount: 60_000 },
    { maxRelativeIncome: 1_230_000, incomeTaxAmount: 30_000, residentTaxAmount: 30_000 },
  ] as SpecificRelativeTier[],

  // その他人的控除
  otherPersonalDeductions: {
    singleParent: { incomeTax: 350_000, residentTax: 300_000 },
    widow: { incomeTax: 270_000, residentTax: 260_000 },
    workingStudent: { incomeTax: 270_000, residentTax: 260_000 },
    disabilityGeneral: { incomeTax: 270_000, residentTax: 260_000 },
    disabilitySpecial: { incomeTax: 400_000, residentTax: 300_000 },
  },

  // 生命保険料控除上限
  lifeInsurance: {
    incomeTaxTotalMax: 120_000,
    incomeTaxGeneralStandardMax: 40_000,
    incomeTaxGeneralChildCareMax: 60_000, // 令和8年・9年特例（23歳未満扶養親族あり）
    residentTaxTotalMax: 70_000,
    residentTaxCategoryMax: 28_000,
    residentTaxOldCategoryMax: 35_000,
  },

  // 地震保険料控除上限
  earthquakeInsurance: {
    incomeTaxMax: 50_000,
    residentTaxMax: 25_000,
  },

  // 住宅ローン控除（令和8年対応：0.7%控除、住民税控除上限は課税所得×5%または97,500円）
  housingLoan: {
    rate: 0.007,
    residentTaxCapRate: 0.05,
    residentTaxMaxCap: 97_500,
    incomeLimit: 20_000_000,
    categories: [
      {
        id: 'certified',
        label: '認定長期優良住宅・認定低炭素住宅',
        description: '最高水準の省エネ・耐震性能を持つ認定住宅',
        standardCap: 45_000_000,
        childCareCap: 50_000_000,
        rate: 0.007,
      },
      {
        id: 'zeh',
        label: 'ZEH水準省エネ住宅',
        description: '高い断熱・省エネ性能を満たすZEH水準住宅',
        standardCap: 35_000_000,
        childCareCap: 45_000_000,
        rate: 0.007,
      },
      {
        id: 'energy',
        label: '省エネ基準適合住宅',
        description: '国の省エネ基準に適合する新築・買取再販住宅',
        standardCap: 30_000_000,
        childCareCap: 40_000_000,
        rate: 0.007,
      },
      {
        id: 'existing_eco',
        label: '既存（中古）省エネ・認定住宅',
        description: '省エネ基準等を満たす中古住宅',
        standardCap: 30_000_000,
        childCareCap: 30_000_000,
        rate: 0.007,
      },
      {
        id: 'existing_other',
        label: '既存（中古）その他住宅',
        description: '一般の中古住宅（控除期間10年）',
        standardCap: 20_000_000,
        childCareCap: 20_000_000,
        rate: 0.007,
      },
    ] as HousingLoanCategory[],
  },

  // 社会保険料の標準概算率（健康保険＋厚生年金＋雇用保険の会社員目安）
  socialInsuranceApproxRates: {
    under40: 0.146,
    over40: 0.154,
    capSalary: 15_000_000, // 厚生年金上限等により高年収では実効率が緩やかに低下する概算補正用
  },
};

export const INITIAL_EMPTY_INPUT: SimulationInput = {
  salaryInputMode: 'annual',
  annualSalary: 5_500_000,
  monthlySalary: 350_000,
  bonusPerTime: 650_000,
  bonusCountPerYear: 2,
  isOver40: false,
  socialInsuranceMode: 'auto',
  manualSocialInsurance: 800_000,

  hasSpouse: false,
  spouseIncome: 0,
  isSpouseElderly: false,
  dependentsUnder16: 0,
  dependentsGeneral: 0,
  dependentsSpecific: 0,
  dependentsElderlyLivingTogether: 0,
  dependentsElderlyOther: 0,
  specificRelativeCount: 0,
  specificRelativeAvgSalary: 1_500_000,

  isSingleParent: false,
  isWidow: false,
  isWorkingStudent: false,
  disabilityGeneralCount: 0,
  disabilitySpecialCount: 0,

  hasHousingLoan: false,
  housingLoanInputMode: 'balance',
  housingLoanBalance: 30_000_000,
  housingCategory: 'zeh',
  isChildCareOrYoungCouple: true,
  directHousingCredit: 210_000,

  lifeInsuranceGeneralNew: 0,
  lifeInsuranceGeneralOld: 0,
  lifeInsuranceMedical: 0,
  lifeInsurancePensionNew: 0,
  lifeInsurancePensionOld: 0,
  earthquakeInsurance: 0,
  idecoAnnual: 0,

  plannedFurusatoAmount: 50_000,
};

export const BLANK_RESET_INPUT: SimulationInput = {
  ...INITIAL_EMPTY_INPUT,
  annualSalary: 0,
  monthlySalary: 0,
  bonusPerTime: 0,
  bonusCountPerYear: 2,
  manualSocialInsurance: 0,
  housingLoanBalance: 0,
  directHousingCredit: 0,
  plannedFurusatoAmount: 0,
};

export const PRESET_PROFILES: PresetProfile[] = [
  {
    id: 'single_basic',
    name: '独身・保険＋iDeCo',
    summary: '年収550万 · 生命保険＋iDeCo月2万円',
    emoji: '💼',
    input: {
      ...INITIAL_EMPTY_INPUT,
      annualSalary: 5_500_000,
      monthlySalary: 350_000,
      bonusPerTime: 650_000,
      bonusCountPerYear: 2,
      lifeInsuranceGeneralNew: 60_000,
      lifeInsuranceMedical: 40_000,
      idecoAnnual: 240_000,
      plannedFurusatoAmount: 60_000,
    },
  },
  {
    id: 'family_mortgage',
    name: '共働き子育て＋住宅ローン',
    summary: '年収700万 · 子1人(16歳未満) · ローン残高3,400万',
    emoji: '🏡',
    input: {
      ...INITIAL_EMPTY_INPUT,
      annualSalary: 7_000_000,
      monthlySalary: 450_000,
      bonusPerTime: 800_000,
      bonusCountPerYear: 2,
      isOver40: false,
      dependentsUnder16: 1,
      hasHousingLoan: true,
      housingLoanBalance: 34_000_000,
      housingCategory: 'zeh',
      isChildCareOrYoungCouple: true,
      lifeInsuranceGeneralNew: 85_000,
      lifeInsuranceMedical: 45_000,
      earthquakeInsurance: 25_000,
      idecoAnnual: 144_000,
      plannedFurusatoAmount: 70_000,
    },
  },
  {
    id: 'college_kid',
    name: '大学生の子あり（特定親族特例）',
    summary: '年収800万 · 配偶者(120万) · 大学生バイト(155万)',
    emoji: '🎓',
    input: {
      ...INITIAL_EMPTY_INPUT,
      annualSalary: 8_000_000,
      monthlySalary: 500_000,
      bonusPerTime: 1_000_000,
      bonusCountPerYear: 2,
      isOver40: true,
      hasSpouse: true,
      spouseIncome: 1_200_000,
      specificRelativeCount: 1,
      specificRelativeAvgSalary: 1_550_000,
      lifeInsuranceGeneralNew: 90_000,
      lifeInsuranceMedical: 50_000,
      lifeInsurancePensionNew: 60_000,
      idecoAnnual: 276_000,
      plannedFurusatoAmount: 90_000,
    },
  },
];

export const TAX_FLOW_STEPS = [
  {
    step: 'STEP 1',
    title: '年収（給与収入）',
    summary: '会社から1年間に支給される「額面」の合計（残業代・賞与含む）',
    formula: 'スタート地点',
  },
  {
    step: 'STEP 2',
    title: '所得（給与所得）',
    summary: '年収から会社員のみなし経費「給与所得控除（最低74万円）」を引いた金額',
    formula: '年収 − 給与所得控除',
  },
  {
    step: 'STEP 3',
    title: '課税所得',
    summary: '所得から「基礎控除・社保・扶養・保険・iDeCo」などの所得控除を引いた金額',
    formula: '所得 − 各種「所得控除」',
  },
  {
    step: 'STEP 4',
    title: '税額決定・税額控除',
    summary: '課税所得 × 税率で出た税金から「住宅ローン控除」などを直接差し引く',
    formula: '(課税所得 × 税率) − 税額控除',
  },
];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    id: 'term-annual-income',
    term: '年収（給与収入 / 額面）',
    category: '基本の用語',
    position: 'ステップ1：すべての計算の出発点',
    shortDesc: '税金や社会保険料が引かれる前の「1年間に会社から支給された総額」です。',
    detail:
      '毎月の基本給・残業代・各種手当（通勤手当の非課税分は除く）・賞与をすべて足した金額で、源泉徴収票では「支払金額」の欄に書かれています。',
    confusionDiff:
      '「手取り」は税金と社会保険料が引かれた後に銀行口座へ振り込まれる金額（およそ年収の75〜85%）。「所得」は年収から給与所得控除を引いた後の税法上の金額です。',
  },
  {
    id: 'term-income',
    term: '所得（給与所得）',
    category: '基本の用語',
    position: 'ステップ2：年収から経費相当を引いた金額',
    shortDesc: '年収から「給与所得控除」を差し引いた後の、税金計算に使うベースの金額です。',
    detail:
      '自営業であれば「売上 − 経費 ＝ 所得」になりますが、会社員は経費の領収書を集める代わりに「給与所得控除」という概算経費を一律で差し引いて所得を求めます。源泉徴収票では「給与所得控除後の金額」にあたります。',
    confusionDiff:
      '「年収（収入）」は引かれる前の総額、「所得」は給与所得控除を引いた後の金額、「課税所得」はさらに基礎控除や扶養控除などを引いた後の金額です。',
  },
  {
    id: 'term-taxable-income',
    term: '課税所得',
    category: '基本の用語',
    position: 'ステップ3：税率（5%〜45%など）を掛ける直前の金額',
    shortDesc: '「所得」からすべての「所得控除」を引いた、実際に税金が掛かる対象額です。',
    detail:
      '給与所得から社会保険料控除・基礎控除・配偶者控除・扶養控除・生命保険料控除・iDeCoなどをすべて引き、1,000円未満を切り捨てた金額です。この金額が0円になれば所得税はかかりません。',
    confusionDiff:
      '「年収500万円」でもそのまま500万円に税率が掛かるわけではなく、各種控除を引いた「課税所得（例：200万円前後）」に対してのみ税率が掛かります。',
  },
  {
    id: 'term-salary-deduction',
    term: '給与所得控除（会社員のみなし経費）',
    category: '基本の用語',
    position: 'ステップ2：年収から所得を出すときに自動で引かれる枠',
    shortDesc: 'スーツ代や通勤・仕事関連の出費の代わりとして、年収に応じて自動で差し引かれる控除です。',
    detail:
      '年末調整で申請しなくても、年収に応じて法律で自動的に差し引かれます。令和8年分は最低保障額が74万円に引き上げられました（年収850万円超は上限195万円）。',
    confusionDiff:
      '「基礎控除」はすべての納税者（自営業含む）が所得から引ける控除ですが、「給与所得控除」は会社員・パート・アルバイト等の給与収入がある人だけが受けられる控除です。',
  },
  {
    id: 'term-deduction-types',
    term: '「所得控除」と「税額控除」の違い',
    category: '基本の用語',
    position: '控除の2大グループ（節税の効き方が大きく異なる）',
    shortDesc: '税率を掛ける前に引くのが「所得控除」、計算後の税金から直接引くのが「税額控除」です。',
    detail:
      '生命保険・扶養・iDeCoなどの「所得控除」は、控除額 × 自分の税率（所得税5〜45%＋住民税10%）の分だけ税金が安くなります。一方、住宅ローン控除などの「税額控除」は、出た税金から控除額の100%をダイレクトに差し引くため節税効果が非常に大きくなります。',
    confusionDiff:
      '「10万円の所得控除」は税率20%（住民税10%込み）なら約2万円の節税ですが、「10万円の税額控除」ならそのまま10万円まるごと税金が減ります。',
  },
  {
    id: 'tax-income-tax',
    term: '所得税（＋復興特別所得税）',
    category: '税金の種類',
    position: '国に納める税金（今年の収入に対して今年精算）',
    shortDesc: '所得が高いほど税率が上がる「累進課税（5%〜45%）」の国の税金です。',
    detail:
      '毎月の給与や賞与から概算で天引き（源泉徴収）されており、12月の「年末調整」で1年分の正確な金額を計算して差額を還付（または徴収）します。計算された税額に2.1%の復興特別所得税が上乗せされます。',
    confusionDiff:
      '「住民税」は一律10%で翌年6月から天引きされますが、「所得税」はその年のうちに年末調整等で精算が完了し、税率も課税所得に応じて5%〜45%の7段階で変化します。',
  },
  {
    id: 'tax-resident-tax',
    term: '住民税（所得割・均等割・森林環境税）',
    category: '税金の種類',
    position: '都道府県・市区町村に納める税金（今年の所得で翌年6月から課税）',
    shortDesc: '課税所得に対して原則一律10%（所得割）＋定額約6,000円（均等割＋森林環境税）の地方税です。',
    detail:
      '今年の1月〜12月の所得をもとに計算され、翌年の6月から翌々年5月までの12ヶ月間で毎月の給与から天引きされます。年末調整で控除を申告すると、翌年6月からの住民税もしっかり安くなります。',
    confusionDiff:
      '年末調整の12月給与で返ってくるのは「所得税」だけですが、実は住民税の減額分（10%）も翌年の手取り増として効いてきます。また新卒1年目に住民税がほぼ無いのは前年の所得が少ないためです。',
  },
  {
    id: 'tax-social-insurance',
    term: '社会保険料（健康保険・厚生年金・雇用保険・介護保険）',
    category: '税金の種類',
    position: '公的保険の掛金（税金ではないが全額が所得控除になる）',
    shortDesc: '病気・老後・失業等に備える公的保険料で、年収の約14.6〜15.4%が天引きされます。',
    detail:
      '税金そのものではありませんが、1年間に給与から天引きされた社会保険料（および自分で払った国民年金など）は、全額が「社会保険料控除」として課税所得から差し引かれます。40歳になると介護保険料が加わります。',
    confusionDiff:
      '手取りが減る要因としては「税金（所得税・住民税）」より「社会保険料」の方が大きい場合が多く、控除の面では生命保険料控除（上限あり）と違って支払額の100%全額が控除されます。',
  },
  {
    id: 'tax-year-end-vs-return',
    term: '年末調整と確定申告の違い',
    category: '税金の種類',
    position: '税金を確定・精算するための2つの手続き',
    shortDesc: '会社が代わりに精算してくれるのが「年末調整」、自分で税務署へ申告するのが「確定申告」です。',
    detail:
      '多くの会社員は11〜12月の年末調整だけで税金の精算が完了します。ただし、医療費控除、住宅ローン控除の1年目、年間6自治体以上のふるさと納税、副業所得が20万円超の場合などは、翌年2〜3月に確定申告を行う必要があります。',
    confusionDiff:
      '確定申告をすると年末調整の内容は上書き（合算再計算）されます。なお、ワンストップ特例で5自治体以内にふるさと納税した場合でも、医療費控除などで確定申告するときはふるさと納税も一緒に申告し直す必要があります。',
  },
  {
    id: 'deduction-basic',
    term: '基礎控除',
    category: '各種控除',
    position: 'ステップ3：所得控除（すべての人に適用される基本の枠）',
    shortDesc: '納税者本人の最低限の生活費には税金を掛けないという考え方の基本控除です。',
    detail:
      '令和8年分の所得税では、合計所得金額に応じて62万円〜最大104万円が差し引かれます（合計所得2,500万円超は対象外）。住民税の基礎控除は43万円です。',
    confusionDiff:
      '「基礎控除」は誰でも使える控除、「給与所得控除」は会社員等の給与から引く経費相当の控除です。年末調整の「基礎控除申告書」は本人の合計所得を申告してこの控除額を確定させる書類です。',
  },
  {
    id: 'deduction-spouse',
    term: '配偶者控除と配偶者特別控除',
    category: '各種控除',
    position: 'ステップ3：所得控除（配偶者の収入に応じて最大38万円）',
    shortDesc: '生計を一にする配偶者の収入が一定以下のとき、納税者の課税所得を減らせる控除です。',
    detail:
      '令和8年分からは配偶者の給与収入が136万円以下（合計所得62万円以下）なら「配偶者控除」（最大38万円）、136万円超〜207万円以下なら収入に応じて段階的に減る「配偶者特別控除」が受けられます（本人の合計所得1,000万円以下が条件）。',
    confusionDiff:
      '「扶養控除」は子どもや親などの親族が対象で、法律上「配偶者」は扶養控除には入らず専用の「配偶者控除／配偶者特別控除」を使います。社会保険の扶養（106万・130万円の壁）とは別ルールです。',
  },
  {
    id: 'deduction-dependent',
    term: '扶養控除（一般・特定・老人・16歳未満）',
    category: '各種控除',
    position: 'ステップ3：所得控除（子どもや親などを養う場合の控除）',
    shortDesc: '合計所得62万円以下（給与収入136万円以下）の親族を養っているときの控除です。',
    detail:
      '年齢により控除額が異なります。一般（16〜18歳・23〜69歳）は所得税38万円、大学生世代の特定扶養（19〜22歳）は63万円、70歳以上の老人扶養は同居58万円・別居48万円です。',
    confusionDiff:
      '「16歳未満の年少扶養親族」は児童手当の支給対象となるため扶養控除額は0円ですが、住民税の非課税判定や、令和8年新設の生命保険料控除特例（23歳未満判定）にはカウントされます。',
  },
  {
    id: 'deduction-insurance',
    term: '生命保険料控除・地震保険料控除',
    category: '各種控除',
    position: 'ステップ3：所得控除（民間の保険料に応じた控除）',
    shortDesc: '保険会社から届く「控除証明書」をもとに申告する、民間保険の掛金に対する控除です。',
    detail:
      '生命保険料控除は「一般生命」「介護医療」「個人年金」の3枠があり、合計で所得税最大12万円・住民税最大7万円まで控除できます。地震保険料控除は支払額全額（所得税最大5万円・住民税最大2.5万円）です。',
    confusionDiff:
      '「社会保険料控除」は支払った全額が控除されますが、「生命保険料控除」は支払額そのままではなく、計算式と上限（各枠4万〜6万円、合計12万円）があります。医療保険やがん保険の多くは「介護医療」枠です。',
  },
  {
    id: 'deduction-ideco',
    term: 'iDeCo（小規模企業共済等掛金控除）',
    category: '各種控除',
    position: 'ステップ3：所得控除（支払った掛金の100%全額を控除）',
    shortDesc: '個人型確定拠出年金（iDeCo）などの積立掛金が、そのまま全額所得から引かれる控除です。',
    detail:
      'たとえば毎月2万円（年24万円）積み立てると、課税所得が24万円減るため、所得税率10%＋住民税10%の人なら年間約4.8万円の節税になります（給与天引きでない場合は年末調整で証明書提出が必要）。',
    confusionDiff:
      '「NISA」は運用益が非課税になる制度で、積立時の所得控除はありません。「iDeCo」は60歳まで原則引き出せない代わりに、積立時の掛金が全額所得控除になる強力な節税枠があります。',
  },
  {
    id: 'deduction-housing',
    term: '住宅ローン控除（住宅借入金等特別控除）',
    category: '各種控除',
    position: 'ステップ4：税額控除（税金から直接差し引く強力な控除）',
    shortDesc: '年末の住宅ローン残高の0.7%を、所得税（引ききれない分は住民税）から直接差し引く制度です。',
    detail:
      'たとえば年末残高が3,000万円なら最大21万円が税金から直接引かれます。初年度のみ確定申告が必要ですが、2年目以降は銀行の「残高証明書」を会社に出せば年末調整で還付されます。',
    confusionDiff:
      '「所得控除」は税率を掛ける前の金額を減らしますが、住宅ローン控除は「税額控除」なので算出された税金そのものを100%減らします。ただし元々納める税金以上に還付されることはありません（住民税上限97,500円）。',
  },
  {
    id: 'basic-deduction-2026',
    term: '基礎控除の大幅引き上げ（最大104万円）',
    category: '令和8年改正',
    position: '令和8年分 改正ポイント（所得税の基礎控除）',
    shortDesc: '合計所得に応じて62万円〜最大104万円まで拡大されました。',
    detail:
      '令和8年度税制改正により、所得税の基礎控除の本則が58万円から62万円に引き上げられたほか、令和8年・9年分の時限措置として合計所得金額132万円以下は104万円、336万円以下は88万円など段階的な特例加算が導入されています。',
    confusionDiff:
      '「所得税」の基礎控除は最大104万円まで段階的に引き上げられましたが、「個人住民税」の基礎控除は43万円のまま据え置かれている点にご注意ください。',
  },
  {
    id: 'wall-178',
    term: '給与所得控除74万円と「178万円の壁」',
    category: '令和8年改正',
    position: '令和8年分 改正ポイント（非課税ラインの拡大）',
    shortDesc: '所得税がかからない給与収入のラインが178万円へ引き上げられました。',
    detail:
      '給与所得控除の最低保障額が特例加算込みで74万円（本則69万円＋特例5万円）となり、基礎控除104万円と合わせて給与収入178万円以下は所得税が発生しません。扶養親族等の所得要件も給与収入136万円以下に緩和されています。',
    confusionDiff:
      '「178万円の壁」は本人の所得税の非課税ライン、「136万円の壁」は配偶者・扶養控除に入れる上限、「106万・130万円の壁」は社会保険（健康保険・年金）の扶養基準であり、それぞれ異なる基準です。',
  },
  {
    id: 'specific-relative',
    term: '特定親族特別控除（19〜22歳）',
    category: '令和8年改正',
    position: '令和8年分 新設控除（ステップ3：所得控除）',
    shortDesc: '大学生等の子がアルバイト収入を増やしても控除が段階的に維持されます。',
    detail:
      '19歳以上23歳未満の親族の合計所得金額が62万円を超えて従来の特定扶養控除（63万円）から外れても、合計所得123万円以下（給与収入目安197万円以下）までは所得に応じて63万円〜3万円の控除が段階的に受けられる新制度です。',
    confusionDiff:
      '年収136万円以下は従来の「特定扶養控除（一律63万円）」、136万円超〜197万円以下は新設の「特定親族特別控除（63万〜3万円の段階減少）」という位置づけになります。',
  },
  {
    id: 'life-insurance-60k',
    term: '子育て世帯の生命保険料控除（上限6万円）',
    category: '令和8年改正',
    position: '令和8年分 改正ポイント（生命保険料控除の拡充）',
    shortDesc: '23歳未満の扶養親族がいると新契約の一般生命保険料控除枠が6万円に拡大します。',
    detail:
      '令和8年・9年分の時限措置として、12月31日時点で23歳未満の扶養親族（16歳未満の子も含む）がいる場合、所得税の一般生命保険料控除（新契約）の上限が従来の4万円から6万円に引き上げられます（支払保険料8万円超で上限6万円）。',
    confusionDiff:
      '一般・介護医療・個人年金の「全体の合計上限12万円」や「住民税の一般枠上限2.8万円（全体7万円）」は従来のまま変更ありません。',
  },
  {
    id: 'furusato-mechanism',
    term: 'ふるさと納税とワンストップ特例制度',
    category: 'ふるさと納税',
    position: 'ステップ3・4：寄附金控除（実質自己負担2,000円）',
    shortDesc: '上限額以内の寄附なら、寄附額から2,000円を引いた全額が翌年の住民税等から差し引かれます。',
    detail:
      '応援したい自治体へ寄附すると、返礼品を受け取りつつ自己負担2,000円を超える部分が税金から控除されます。年間5自治体以内なら「ワンストップ特例申請」を使うことで確定申告なしで全額住民税から控除されます。',
    confusionDiff:
      '「節税（支払う総額が減る）」ではなく「来年払う税金を今年先に寄附として前払いし、返礼品分がお得になる制度」です。確定申告する場合は所得税還付＋住民税減額、ワンストップ特例は全額住民税減額で精算されます。',
  },
  {
    id: 'furusato-housing',
    term: '住宅ローン控除とふるさと納税の併用',
    category: 'ふるさと納税',
    position: '併用時の注意点（住民税への影響）',
    shortDesc: '所得税から引ききれない住宅ローン控除がある場合、ふるさと納税の上限額に影響します。',
    detail:
      'ふるさと納税の自己負担2,000円上限は「住民税所得割の20%」が基準です。住宅ローン控除が所得税だけで引ききれず住民税からも控除されている場合、住民税所得割が小さくなるため上限額が下がることがあります。',
    confusionDiff:
      '簡易な年収早見表だけを見ると上限オーバーになることがあるため、住宅ローン控除がある方は「住宅ローン控除後の住民税」を考慮できる本シミュレーターで確認するのが安全です。',
  },
  {
    id: 'year-end-adjustment-effect',
    term: '年末調整の「節税効果」とは？',
    category: '基本の用語',
    position: '還付金＋翌年度住民税減額の合算メリット',
    shortDesc: '12月の還付金だけでなく「翌年6月からの住民税の安さ」も含めたトータル節税額です。',
    detail:
      '年末調整で各種控除を申告すると、12月の給与で精算される所得税（還付金）だけでなく、翌年6月から天引きされる住民税も連動して安くなります。本アプリの「節税効果👛」はこの両方を合算した年間トータルの節税額を表示しています。',
    confusionDiff:
      '「年末調整の還付金」は毎月の源泉徴収で払いすぎていた所得税が12月に戻る金額のことで、「節税効果」は控除を申告しなかった場合と比べて年間でどれだけ税負担が減ったかを表します。',
  },
];
