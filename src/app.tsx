import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Calculator,
  ArrowRightLeft,
  Settings2,
  Moon,
  Sun,
  Check,
  ExternalLink,
} from "lucide-react";
import { Planner } from "./Budget";
import { Converter } from "./Converter";
import { Plans } from "./Plans";
import {
  defaults,
  extension,
  read,
  write,
  subscribe,
  type State,
} from "./store";
import "./app.css";

const popup = document.body.className === "popup";
const navigation = [
  ["budget", "项目预算", Calculator],
  ["quick", "积分换算", ArrowRightLeft],
  ["plans", "套餐设置", Settings2],
] as const;
const page = () => location.hash.slice(1) || "budget";
async function launch() {
  const [catalog, budget, quick, theme] = await Promise.all([
    read("catalog"),
    read("budget"),
    read("quick"),
    read("theme"),
  ]);
  if (extension && popup) {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.url) {
      const host = new URL(tab.url).hostname;
      const plan = catalog.plans.find((p) => {
        const domain = p.host.replace(/^www\./, "");
        return domain && (domain === host || host.endsWith("." + domain));
      });
      if (plan) quick.platform = plan.platform;
    }
  }
  createRoot(document.getElementById("root")!).render(
    <App initial={{ catalog, budget, quick, theme }} />,
  );
}
function App({ initial }: { initial: State }) {
  const [state, set] = useState(initial);
  const [failed, fail] = useState(false);
  const [current, setPage] = useState(page);
  const { budget, catalog, quick, theme } = state;
  useEffect(() => {
    const sync = () => setPage(page());
    window.addEventListener("hashchange", sync);
    const stops = (Object.keys(defaults) as (keyof State)[]).map((key) =>
      subscribe(key, (value) => set((s) => ({ ...s, [key]: value }))),
    );
    return () => {
      window.removeEventListener("hashchange", sync);
      stops.forEach((stop) => stop());
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  async function save<K extends keyof State>(key: K, value: State[K]) {
    set((s) => ({ ...s, [key]: value }));
    try {
      await write(key, value);
      return true;
    } catch {
      fail(true);
      return false;
    }
  }
  function go(key: string) {
    if (popup && extension) {
      void chrome.tabs.create({
        url: chrome.runtime.getURL("index.html#" + key),
      });
    } else if (popup) location.href = "index.html#" + key;
    else location.hash = key;
  }
  return (
    <>
      <header>
        <div className="top">
          <div className="brand">
            <img src="logo.png" alt="" />
            AI Cost
          </div>
          {!popup && (
            <nav>
              {navigation.map(([key, name, Icon]) => (
                <button
                  key={key}
                  className={key === current ? "active" : ""}
                  onClick={() => go(key)}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </nav>
          )}
          <div className="actions">
            {popup ? (
              <button aria-label="套餐设置" onClick={() => go("plans")}>
                <Settings2 />
              </button>
            ) : (
              <small>
                {!failed && (
                  <>
                    <Check />
                    已保存到本地
                  </>
                )}
              </small>
            )}
            <button
              title="切换主题"
              onClick={() =>
                save("theme", theme === "light" ? "dark" : "light")
              }
            >
              {theme === "light" ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      <main>
        {failed && <p className="red">本地保存失败，请检查浏览器存储权限。</p>}
        {current === "quick" || popup ? (
          <Converter
            q={quick}
            c={catalog}
            save={(q) => save("quick", q)}
            setCatalog={(c) => save("catalog", c)}
            popup={popup}
            useCost={async (value) => {
              if (await save("budget", { ...budget, video: value }))
                go("budget");
            }}
          />
        ) : current === "plans" ? (
          <Plans c={catalog} save={(c) => save("catalog", c)} />
        ) : (
          <Planner b={budget} save={(b) => save("budget", b)} />
        )}
        {popup && (
          <button className="plain" onClick={() => go("budget")}>
            打开预算工具
            <ExternalLink />
          </button>
        )}
      </main>
    </>
  );
}
launch().catch(() => {
  document.body.innerText =
    "无法读取本地数据，请检查浏览器存储权限并重新打开。";
});
