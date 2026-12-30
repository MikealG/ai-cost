import {
  ArrowRight,
  ArrowRightLeft,
  Coins,
  History,
  Repeat2,
} from "lucide-react";
import {
  type Catalog,
  type Quick,
  compact,
  convert,
  money,
  planFor,
  rate,
  tone,
} from "./model.ts";
import { Field } from "./Field";

type Props = {
  q: Quick;
  c: Catalog;
  save: (q: Quick) => void;
  setCatalog: (c: Catalog) => void;
  popup: boolean;
  useCost: (value: number) => void;
};
export function Converter({ q, c, save, setCatalog, popup, useCost }: Props) {
  const update = (partial: Partial<Quick>) => save({ ...q, ...partial });
  const plan = planFor(c, q.platform) ?? c.plans[0];
  const { cost, points, total, spent } = convert(q, plan);
  const options = c.plans.filter((p) => p.platform === plan.platform);
  const unitPrice = rate(plan);
  return (
    <>
      {!popup && (
        <div className="title">
          <h1>积分快捷换算</h1>
        </div>
      )}
      <div className="layout calculator">
        <section className="card">
          <h2>
            <Coins />
            积分换算
          </h2>
          <div className="pair">
            <label>
              平台
              <select
                value={plan.platform}
                onChange={(e) => update({ platform: e.target.value })}
              >
                {[...new Set(c.plans.map((p) => p.platform))].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              当前套餐
              <select
                value={plan.id}
                onChange={(e) =>
                  setCatalog({
                    ...c,
                    active: { ...c.active, [plan.platform]: e.target.value },
                  })
                }
              >
                {options.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted">
            1 积分 ≈ ¥{compact(unitPrice)} · {money(plan.price)} /{" "}
            {compact(plan.points + plan.bonus)} 积分
          </p>
          <div className="convert">
            <Field
              key={String(q.reverse)}
              label={q.reverse ? "单次金额" : "单次积分"}
              value={q.amount}
              unit={q.reverse ? "元" : "积分"}
              onChange={(amount) => update({ amount })}
            />
            <button
              title="切换换算方向"
              aria-label="切换换算方向"
              onClick={() =>
                update({
                  reverse: !q.reverse,
                  amount: q.reverse ? points : cost,
                })
              }
            >
              <ArrowRightLeft />
            </button>
            <Field
              label="生成数量"
              value={q.count}
              unit="次"
              min={1}
              integer
              onChange={(count) => update({ count })}
            />
          </div>
          <div className="total">
            预计合计 <strong className={tone(cost, c)}>{money(total)}</strong>
            <span>{compact(points * q.count)} 积分</span>
          </div>
          <div className="row">
            单次成本
            <b>
              {money(cost)} · {compact(points)} 积分
            </b>
          </div>
          <button className="primary" onClick={() => useCost(cost)}>
            用单次成本预估视频预算
            <ArrowRight />
          </button>
        </section>
        <div className="summary">
          <section className="card">
            <h2>
              <Repeat2 />
              重复生成成本
            </h2>
            {[3, 5, 10].map((n) => (
              <div key={n} className="row">
                生成 {n} 次 <small>{compact(n * points)} 积分</small>
                <b>{money(cost * n)}</b>
              </div>
            ))}
          </section>
          {!popup && (
            <section className="card">
              <h2>
                <History />
                余额差值
              </h2>
              <div className="pair">
                <Field
                  label="创作前余额"
                  unit="积分"
                  value={q.before}
                  onChange={(before) => update({ before })}
                />
                <Field
                  label="创作后余额"
                  unit="积分"
                  value={q.after}
                  onChange={(after) => update({ after })}
                />
              </div>
              <Field
                label="期间新增（充值、赠送等）"
                unit="积分"
                value={q.added}
                onChange={(added) => update({ added })}
              />
              {spent < 0 ? (
                <p className="red">余额增加，请核对新增积分</p>
              ) : (
                <div className="strip">
                  消耗 {compact(spent)} 积分<b>{money(spent * unitPrice)}</b>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
