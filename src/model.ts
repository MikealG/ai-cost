export type Plan = {
  id: string;
  platform: string;
  host: string;
  name: string;
  price: number;
  points: number;
  bonus: number;
};
export const starter: Plan = {
  id: "example",
  platform: "LibTV",
  host: "www.libtv.com",
  name: "标准版（示例）",
  price: 66,
  points: 1500,
  bonus: 0,
};
export const defaultCatalog = {
  plans: [starter],
  active: { LibTV: "example" } as Record<string, string>,
  warn: 5,
  high: 10,
  enabled: true,
};
export type Catalog = typeof defaultCatalog;
export function planFor(catalog: Catalog, platform: string) {
  return (
    catalog.plans.find(
      (p) => p.platform === platform && p.id === catalog.active[platform],
    ) ?? catalog.plans.find((p) => p.platform === platform)
  );
}
export function rate(plan: Plan) {
  return plan.price / (plan.points + plan.bonus);
}
export const money = (n: number) =>
  "¥" +
  n.toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const compact = (n: number) =>
  n.toLocaleString("zh-CN", { maximumFractionDigits: 6 });
export function tone(cost: number, c: Catalog) {
  return cost >= c.high ? "red" : cost >= c.warn ? "amber" : "green";
}
export function readPoints(text: string) {
  const value = text.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)) return null;
  const n = Number(value.replaceAll(",", ""));
  return Number.isFinite(n) ? n : null;
}
export const initialBudget = {
  duration: 180,
  length: 5,
  image: 0.5,
  images: 4,
  video: 5,
  tries: [2, 4, 8],
  extra: 50,
  limit: 1000,
};
export type Budget = typeof initialBudget;
export function estimate(b: Budget) {
  const shots = Math.max(
    1,
    Math.ceil(Number((b.duration / b.length).toPrecision(15))),
  );
  const images = shots * b.image * b.images;
  const fixed = images + b.extra;
  const costs = b.tries.map((count) => fixed + shots * count * b.video);
  const difference = b.limit - fixed;
  const available =
    Math.abs(difference) <= Number.EPSILON * Math.max(b.limit, fixed)
      ? 0
      : difference;
  const capacity =
    b.video > 0 && available >= 0
      ? Math.floor(Number((available / b.video).toPrecision(15)))
      : null;
  return { shots, images, fixed, costs, available, capacity };
}
export const initialQuick = {
  platform: "LibTV",
  amount: 180,
  reverse: false,
  count: 1,
  before: 0,
  after: 0,
  added: 0,
};
export type Quick = typeof initialQuick;
export function convert(q: Quick, plan: Plan) {
  const unit = rate(plan);
  const cost = q.reverse ? q.amount : q.amount * unit;
  const points = q.reverse ? q.amount / unit : q.amount;
  const spent = Number((q.before + q.added - q.after).toFixed(9));
  return { cost, points, spent, total: cost * q.count };
}
