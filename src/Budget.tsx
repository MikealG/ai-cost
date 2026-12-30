import { useState } from "react";
import {
  Clapperboard,
  Layers3,
  ChartPie,
  SlidersHorizontal,
  Wallet,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { Field } from "./Field";
import {
  type Budget,
  estimate,
  initialBudget,
  money,
  compact,
} from "./model.ts";

function Waves() {
  return (
    <svg
      aria-hidden="true"
      className="waves"
      viewBox="0 0 365 190"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 38 }, (_, i) => (
        <path
          key={i}
          d={`M 0 ${171 + i * 2} C 126 ${172 - i * 4} 145 ${-70 + i * 6} 236 ${42 + i * 2} S 313 ${152 - i * 4} 385 ${28 + i * 2}`}
          fill="none"
          stroke={i < 21 ? "#7ef3ef" : "#93bfff"}
          strokeWidth=".95"
          opacity={0.6 - i * 0.009}
        />
      ))}
    </svg>
  );
}
export function Planner({ b, save }: { b: Budget; save: (v: Budget) => void }) {
  const [adjust, setAdjust] = useState(false);
  const update = (v: Partial<Budget>) => save({ ...b, ...v });
  const { costs, shots, images, available, capacity } = estimate(b);
  const total = costs[1];
  const rows = [
    ["视频生成", shots * b.tries[1] * b.video],
    ["图片生成", images],
    ["其他费用", b.extra],
  ] as const;
  const labels = ["乐观", "正常", "保守"];
  const unordered = b.tries[0] > b.tries[1] || b.tries[1] > b.tries[2];
  function setTries(i: number, value: number) {
    update({ tries: b.tries.map((n, j) => (j === i ? value : n)) });
  }
  return (
    <>
      <div className="title">
        <h1>项目预算</h1>
        <button
          className="plain"
          onClick={() => {
            if (confirm("将当前项目参数恢复为示例值？")) save(initialBudget);
          }}
        >
          <RotateCcw />
          重置参数
        </button>
      </div>
      <div className="layout">
        <div className="card settings">
          <h2>
            <Clapperboard />
            作品参数
          </h2>
          <div className="pair">
            <Field
              label="成片时长"
              unit="秒"
              value={b.duration}
              min={0.01}
              onChange={(duration) => update({ duration })}
            />
            <Field
              label="平均镜头时长"
              unit="秒"
              min={0.01}
              value={b.length}
              onChange={(length) => update({ length })}
            />
          </div>
          <div className="strip">
            <span>预计镜头数</span>
            <b>{compact(shots)} 个</b>
          </div>
          <hr />
          <h2>
            <Layers3 />
            生成成本
          </h2>
          <div className="pair">
            <Field
              label="单次视频成本"
              unit="元"
              value={b.video}
              onChange={(video) => update({ video })}
            />
            <Field
              label="每镜头生成视频"
              unit="次"
              min={1}
              integer
              value={b.tries[1]}
              onChange={(value) => setTries(1, value)}
            />
            <Field
              label="单张图片成本"
              unit="元"
              value={b.image}
              onChange={(image) => update({ image })}
            />
            <Field
              label="每镜头生成图片"
              unit="张"
              integer
              value={b.images}
              onChange={(images) => update({ images })}
            />
          </div>
          <Field
            label="其他费用（音乐、配音、后期等）"
            unit="元"
            value={b.extra}
            onChange={(extra) => update({ extra })}
          />
        </div>
        <div className="summary">
          <div className="hero">
            <Waves />
            <span>预计总成本 · 正常预算</span>
            <strong aria-live="polite">{money(total)}</strong>
            <div className="pair">
              <div>
                每分钟成本<b>{money((total * 60) / b.duration)}</b>
              </div>
              <div>
                平均每镜头<b>{money(total / shots)}</b>
              </div>
            </div>
          </div>
          <section className="card">
            <h2>
              <ChartPie />
              成本构成
            </h2>
            <div className="bar">
              {rows.map(([name, n], i) => (
                <i
                  key={name}
                  className={"color" + i}
                  style={{ width: (total ? (n / total) * 100 : 0) + "%" }}
                />
              ))}
            </div>
            {rows.map(([name, n], i) => (
              <div key={name} className="row">
                <i className={"dot color" + i} />
                {name}
                <small>{total ? ((n / total) * 100).toFixed(1) : 0}%</small>
                <b>{money(n)}</b>
              </div>
            ))}
          </section>
        </div>
        <section className="card scenarios">
          <h2>
            <SlidersHorizontal />
            三档预算
            <button
              className="plain"
              aria-expanded={adjust}
              onClick={() => setAdjust(!adjust)}
            >
              调整次数
              <ChevronDown />
            </button>
          </h2>
          <div className="tiers">
            {labels.map((label, i) => (
              <div key={label}>
                {label}
                <b>{money(costs[i])}</b>
                {adjust ? (
                  <Field
                    label={label + "档每镜头视频"}
                    value={b.tries[i]}
                    onChange={(v) => setTries(i, v)}
                    min={1}
                    integer
                    unit="次"
                  />
                ) : (
                  <small>视频 {b.tries[i]} 次 / 镜头</small>
                )}
              </div>
            ))}
          </div>
          {unordered && (
            <p className="amber">
              请调整视频生成次数，保持乐观 ≤ 正常 ≤ 保守。
            </p>
          )}
        </section>
        <section className="card reverse">
          <h2>
            <Wallet />
            预算反推
          </h2>
          <Field
            label="可用总预算"
            unit="元"
            value={b.limit}
            onChange={(limit) => update({ limit })}
          />
          <div className="row">
            扣除图片及其他费用后<b>{money(available)}</b>
          </div>
          {available < 0 ? (
            <p className="red">预算不足以支付图片和其他费用</p>
          ) : capacity === null ? (
            <p>视频单价为零，次数不限</p>
          ) : (
            <p>
              可生成视频 <b>{compact(capacity)}</b> 次，平均每镜头{" "}
              <b>{(capacity / shots).toFixed(2)}</b> 次
            </p>
          )}
        </section>
      </div>
    </>
  );
}
