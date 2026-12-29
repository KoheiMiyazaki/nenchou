import React, { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import {
  GLOSSARY_ITEMS,
  TAX_FLOW_STEPS,
  type GlossaryCategory,
} from '../data/taxRules2026';

const CATEGORIES: ('すべて' | GlossaryCategory)[] = [
  'すべて',
  '基本の用語',
  '税金の種類',
  '各種控除',
  '令和8年改正',
  'ふるさと納税',
];

export const GlossaryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'すべて' | GlossaryCategory>('すべて');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ITEMS.filter((item) => {
      const catMatch = category === 'すべて' || item.category === category;
      const textMatch =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        (item.confusionDiff?.toLowerCase().includes(q) ?? false);
      return catMatch && textMatch;
    });
  }, [query, category]);

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
          <span aria-hidden="true" className="mr-2">
            🔰
          </span>
          初心者向け 税金・年末調整ガイド
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
          「年収と所得の違い」「所得税と住民税の仕組み」「各控除が計算のどこに効くか」など、年末調整やふるさと納税でつまずきやすい用語を、位置づけと混同しやすい言葉の違い付きでわかりやすく解説しています。
        </p>
      </div>

      {/* 給料から税金が決まるまでの全体像（位置づけマップ） */}
      <section
        aria-label="税金計算の4ステップ全体像"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <h2 className="text-base font-bold text-slate-900">
            まず押さえたい「税金が決まるまでの4ステップ」
          </h2>
          <span className="text-xs text-slate-500">
            上から順に差し引かれて最終の税額が決まります
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {TAX_FLOW_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="relative flex flex-col justify-between p-4 rounded-lg bg-slate-50 border border-slate-200"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-blue-700 font-numeric">{item.step}</span>
                  {idx < TAX_FLOW_STEPS.length - 1 && (
                    <ArrowRight
                      className="w-3.5 h-3.5 text-slate-400 hidden md:inline"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900">{item.title}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200/80 text-xs font-semibold text-slate-700 font-numeric">
                {item.formula}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 検索 & カテゴリフィルタ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="キーワードで検索（例: 所得、手取り、税額控除、178万）"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 用語カード一覧 */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">該当する解説項目が見つかりませんでした。</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('すべて');
            }}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            検索条件をリセット
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.position}</span>
                </div>
                <h2 className="text-base font-bold text-slate-900">{item.term}</h2>
                <p className="text-xs font-semibold text-blue-800">{item.shortDesc}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
              </div>

              {item.confusionDiff && (
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800">混同しやすい用語との違い：</span>
                  {item.confusionDiff}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
