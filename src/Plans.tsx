import { useState } from "react";
import { Bell, Check, Pencil, Plus, Trash2, WalletCards } from "lucide-react";
import { Field } from "./Field";
import {
  type Catalog,
  type Plan,
  money,
  compact,
  rate,
  planFor,
} from "./model.ts";
export function Plans({ c, save }: { c: Catalog; save: (c: Catalog) => void }) {
  const [draft, edit] = useState<Plan | null>(null);
  const [error, report] = useState("");
  const change = (value: Partial<Plan>) =>
    draft && edit({ ...draft, ...value });
  function submit() {
    if (!draft) return;
    let platform = draft.platform.trim();
    const match = c.plans.find(
      (p) => p.platform.toLowerCase() === platform.toLowerCase(),
    );
    if (match) platform = match.platform;
    const name = draft.name.trim();
    let host = draft.host
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, "")
      .split("/")[0]
      .replace(/^www\./, "");
    if (platform.toLowerCase() === "libtv") {
      platform = "LibTV";
      host = "libtv.com";
    }
    const others = c.plans.filter((p) => p.id !== draft.id);
    if (
      !name ||
      !platform ||
      draft.price <= 0 ||
      draft.points + draft.bonus <= 0
    )
      return report("请填写平台、套餐和大于零的实付金额与总积分");
    if (host && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host))
      return report("请填写网站域名，如 libtv.com");
    if (others.some((p) => p.platform === platform && p.name === name))
      return report("该平台下已有同名套餐");
    if (
      host &&
      others.some(
        (p) => p.platform !== platform && p.host.replace(/^www\./, "") === host,
      )
    )
      return report("该域名已关联其他平台");
    const plan = {
      ...draft,
      name,
      platform,
      host,
      id: draft.id || crypto.randomUUID(),
    };
    const plans = [
      ...others.map((p) => (p.platform === platform ? { ...p, host } : p)),
      plan,
    ];
    save({ ...c, plans, active: { ...c.active, [platform]: plan.id } });
    edit(null);
  }
  return (
    <>
      <div className="title">
        <h1>平台与套餐</h1>
        <button
          className="primary"
          onClick={() => {
            report("");
            edit({
              id: "",
              platform: "",
              name: "",
              price: 0,
              points: 0,
              bonus: 0,
              host: "",
            });
          }}
        >
          <Plus />
          添加套餐
        </button>
      </div>
      <div className="layout">
        <section className="card">
          {draft ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <h2>
                <WalletCards />
                {draft.id ? "编辑套餐" : "添加套餐"}
              </h2>
              <div className="pair">
                <label>
                  平台名称
                  <input
                    required
                    list="platforms"
                    placeholder="如 即梦"
                    value={draft.platform}
                    onChange={(e) => {
                      const platform = e.target.value;
                      change({
                        platform,
                        host:
                          c.plans.find((p) => p.platform === platform)?.host ??
                          "",
                      });
                    }}
                  />
                  <datalist id="platforms">
                    {[...new Set(c.plans.map((p) => p.platform))].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </datalist>
                </label>
                <label>
                  套餐名称
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => change({ name: e.target.value })}
                  />
                </label>
              </div>
              <label>
                平台域名（可选，用于打开插件时选择平台）
                <input
                  placeholder="如 libtv.com"
                  value={draft.host}
                  onChange={(e) => change({ host: e.target.value })}
                />
              </label>
              <Field
                label="实付金额"
                unit="元"
                value={draft.price}
                onChange={(price) => change({ price })}
              />
              <div className="pair">
                <Field
                  label="套餐积分"
                  unit="积分"
                  value={draft.points}
                  onChange={(points) => change({ points })}
                />
                <Field
                  label="额外赠送"
                  unit="积分"
                  value={draft.bonus}
                  onChange={(bonus) => change({ bonus })}
                />
              </div>
              {error && (
                <p role="alert" className="red">
                  {error}
                </p>
              )}
              <footer>
                <button type="button" onClick={() => edit(null)}>
                  取消
                </button>
                <button className="primary">保存并启用</button>
              </footer>
            </form>
          ) : (
            <>
              <h2>
                <WalletCards />
                我的套餐
              </h2>
              {c.plans.map((plan) => {
                const active = planFor(c, plan.platform)?.id === plan.id;
                return (
                  <article key={plan.id}>
                    <div>
                      <b>
                        {plan.platform} · {plan.name}
                      </b>
                      <p>
                        {money(plan.price)} /{" "}
                        {compact(plan.points + plan.bonus)} 积分
                      </p>
                      <small>1 积分 ≈ ¥{compact(rate(plan))}</small>
                    </div>
                    <footer>
                      <button
                        className="plain"
                        disabled={active}
                        onClick={() =>
                          save({
                            ...c,
                            active: { ...c.active, [plan.platform]: plan.id },
                          })
                        }
                      >
                        {active ? (
                          <>
                            <Check />
                            使用中
                          </>
                        ) : (
                          "启用"
                        )}
                      </button>
                      <button
                        title="编辑"
                        onClick={() => {
                          edit(plan);
                          report("");
                        }}
                      >
                        <Pencil />
                      </button>
                      <button
                        title="删除"
                        disabled={c.plans.length === 1}
                        onClick={() => {
                          if (confirm("删除套餐「" + plan.name + "」？"))
                            save({
                              ...c,
                              plans: c.plans.filter((p) => p.id !== plan.id),
                            });
                        }}
                      >
                        <Trash2 />
                      </button>
                    </footer>
                  </article>
                );
              })}
              <p className="muted">
                每个平台可启用一个套餐。请按同一计费周期填写实付金额和积分。至少保留一个套餐。
              </p>
            </>
          )}
        </section>
        <section className="card">
          <h2>
            <Bell />
            单次消费提醒
          </h2>
          <div className="pair">
            <Field
              label="橙色提醒"
              unit="元起"
              value={c.warn}
              onChange={(warn) => save({ ...c, warn })}
            />
            <Field
              label="红色提醒"
              unit="元起"
              value={c.high}
              onChange={(high) => save({ ...c, high })}
            />
          </div>
          {c.warn >= c.high && (
            <p className="red">红色阈值应高于橙色，重叠时优先显示红色。</p>
          )}
          <hr />
          <label className="check">
            <input
              type="checkbox"
              checked={c.enabled}
              onChange={(e) => save({ ...c, enabled: e.target.checked })}
            />
            在 LibTV 生成按钮旁显示人民币
          </label>
          <p className="muted">
            需加载浏览器插件并配置 LibTV 套餐。其他平台可通过插件快捷换算。
          </p>
        </section>
      </div>
    </>
  );
}
