import { useState, useEffect, useRef } from "react";

const CATEGORIES = {
  income: [
    { id: "salary", label: "Salario", emoji: "💼" },
    { id: "freelance", label: "Freelance", emoji: "🖥️" },
    { id: "investment", label: "Inversión", emoji: "📈" },
    { id: "other_in", label: "Otro", emoji: "➕" },
  ],
  expense: [
    { id: "food", label: "Comida", emoji: "🍽️" },
    { id: "transport", label: "Transporte", emoji: "🚗" },
    { id: "housing", label: "Vivienda", emoji: "🏠" },
    { id: "health", label: "Salud", emoji: "💊" },
    { id: "entertainment", label: "Ocio", emoji: "🎬" },
    { id: "shopping", label: "Compras", emoji: "🛍️" },
    { id: "other_ex", label: "Otro", emoji: "➖" },
  ],
};

const ALL_CATS = [...CATEGORIES.income, ...CATEGORIES.expense];

const fmt = (n) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("es-MX", { day: "numeric", month: "short" });

const STORAGE_KEY = "finanzas_mvp_v1";

export default function App() {
  const [txs, setTxs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : sampleData();
    } catch {
      return sampleData();
    }
  });
  const [view, setView] = useState("dashboard"); // dashboard | add | history
  const [form, setForm] = useState({ type: "expense", amount: "", category: "food", note: "", date: today() });
  const [filterMonth, setFilterMonth] = useState(currentMonth());
  const [toast, setToast] = useState(null);
  const amountRef = useRef();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(txs));
  }, [txs]);

  useEffect(() => {
    if (view === "add" && amountRef.current) amountRef.current.focus();
  }, [view]);

  const monthTxs = txs.filter((t) => t.date.startsWith(filterMonth));
  const totalIncome = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  const expByCategory = CATEGORIES.expense.map((cat) => ({
    ...cat,
    total: monthTxs.filter((t) => t.type === "expense" && t.category === cat.id).reduce((s, t) => s + t.amount, 0),
  })).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  const maxCatTotal = expByCategory[0]?.total || 1;

  function addTransaction() {
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      showToast("Ingresa un monto válido");
      return;
    }
    const newTx = {
      id: Date.now(),
      type: form.type,
      amount: Number(form.amount),
      category: form.category,
      note: form.note.trim() || getCatLabel(form.category),
      date: form.date,
    };
    setTxs((prev) => [newTx, ...prev]);
    setForm({ type: "expense", amount: "", category: "food", note: "", date: today() });
    setView("dashboard");
    showToast("✓ Transacción guardada");
  }

  function deleteTransaction(id) {
    setTxs((prev) => prev.filter((t) => t.id !== id));
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  function getCatLabel(id) {
    return ALL_CATS.find((c) => c.id === id)?.label || id;
  }
  function getCatEmoji(id) {
    return ALL_CATS.find((c) => c.id === id)?.emoji || "•";
  }

  const months = getLastMonths(6);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0d0d0f; }
        :root {
          --bg: #0d0d0f;
          --bg2: #141417;
          --bg3: #1c1c21;
          --border: rgba(255,255,255,0.07);
          --gold: #c9a84c;
          --gold2: #e8c97a;
          --red: #e05c5c;
          --green: #5cc4a0;
          --text: #f0ede6;
          --muted: #7a7a8a;
          --radius: 16px;
        }
        .app {
          font-family: 'DM Sans', sans-serif;
          color: var(--text);
          min-height: 100vh;
          background: var(--bg);
          max-width: 420px;
          margin: 0 auto;
          position: relative;
          padding-bottom: 88px;
        }
        .header {
          padding: 20px 20px 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .header-title {
          font-family: 'DM Serif Display', serif;
          font-size: 24px;
          color: var(--gold);
          letter-spacing: -0.5px;
        }
        .month-select {
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          padding: 6px 10px;
          border-radius: 8px;
          outline: none;
          cursor: pointer;
        }
        /* BALANCE CARD */
        .balance-card {
          margin: 16px 20px;
          background: linear-gradient(135deg, #1a1608 0%, #1c1c21 60%, #0d1a12 100%);
          border: 1px solid rgba(201,168,76,0.2);
          border-radius: var(--radius);
          padding: 24px 24px 20px;
          position: relative;
          overflow: hidden;
        }
        .balance-card::before {
          content: '';
          position: absolute;
          top: -40px; right: -40px;
          width: 160px; height: 160px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(201,168,76,0.12) 0%, transparent 70%);
          pointer-events: none;
        }
        .balance-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 6px;
        }
        .balance-amount {
          font-family: 'DM Serif Display', serif;
          font-size: 42px;
          letter-spacing: -1px;
          color: var(--gold2);
          line-height: 1;
          margin-bottom: 20px;
        }
        .balance-amount.negative { color: var(--red); }
        .balance-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .balance-stat {
          background: rgba(255,255,255,0.04);
          border-radius: 10px;
          padding: 10px 12px;
        }
        .stat-label {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
        .stat-label.inc { color: var(--green); }
        .stat-label.exp { color: var(--red); }
        .stat-value {
          font-family: 'DM Serif Display', serif;
          font-size: 20px;
          letter-spacing: -0.5px;
        }
        .stat-value.inc { color: var(--green); }
        .stat-value.exp { color: var(--red); }
        /* SECTION */
        .section {
          padding: 0 20px;
          margin-bottom: 20px;
        }
        .section-title {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 12px;
        }
        /* CATEGORIES BARS */
        .cat-item {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }
        .cat-emoji { font-size: 18px; width: 28px; text-align: center; }
        .cat-info { flex: 1; }
        .cat-name { font-size: 13px; font-weight: 500; color: var(--text); margin-bottom: 4px; }
        .cat-bar-bg {
          height: 4px;
          background: var(--bg3);
          border-radius: 2px;
          overflow: hidden;
        }
        .cat-bar-fill {
          height: 100%;
          border-radius: 2px;
          background: linear-gradient(90deg, var(--gold), var(--gold2));
          transition: width 0.4s ease;
        }
        .cat-amount { font-size: 13px; font-weight: 600; color: var(--text); white-space: nowrap; }
        /* RECENT TXS */
        .tx-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid var(--border);
        }
        .tx-item:last-child { border-bottom: none; }
        .tx-emoji {
          width: 38px; height: 38px;
          background: var(--bg3);
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
          flex-shrink: 0;
        }
        .tx-info { flex: 1; min-width: 0; }
        .tx-note { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tx-date { font-size: 11px; color: var(--muted); margin-top: 2px; }
        .tx-amount { font-family: 'DM Serif Display', serif; font-size: 17px; font-weight: 400; }
        .tx-amount.income { color: var(--green); }
        .tx-amount.expense { color: var(--red); }
        .tx-del {
          background: none; border: none; color: var(--muted); cursor: pointer;
          font-size: 16px; padding: 4px; margin-left: 4px; opacity: 0.5;
          transition: opacity 0.2s;
        }
        .tx-del:hover { opacity: 1; }
        .empty { text-align: center; padding: 40px 0; color: var(--muted); font-size: 14px; }
        /* BOTTOM NAV */
        .bottom-nav {
          position: fixed;
          bottom: 0; left: 50%;
          transform: translateX(-50%);
          width: 100%; max-width: 420px;
          background: rgba(20,20,23,0.95);
          backdrop-filter: blur(12px);
          border-top: 1px solid var(--border);
          display: flex;
          padding: 10px 0 20px;
        }
        .nav-btn {
          flex: 1; display: flex; flex-direction: column; align-items: center;
          gap: 3px; background: none; border: none; cursor: pointer;
          color: var(--muted); font-family: 'DM Sans', sans-serif;
          font-size: 10px; font-weight: 600; letter-spacing: 0.5px;
          transition: color 0.2s;
        }
        .nav-btn.active { color: var(--gold); }
        .nav-icon { font-size: 20px; }
        .nav-btn.add-btn {
          position: relative;
          top: -18px;
        }
        .add-circle {
          width: 52px; height: 52px;
          background: linear-gradient(135deg, var(--gold), var(--gold2));
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: 26px;
          color: #0d0d0f;
          box-shadow: 0 4px 20px rgba(201,168,76,0.4);
        }
        /* ADD FORM */
        .form-view {
          padding: 20px;
          animation: fadeUp 0.2s ease;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .form-title {
          font-family: 'DM Serif Display', serif;
          font-size: 26px;
          color: var(--gold);
          margin-bottom: 24px;
        }
        .type-toggle {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: var(--bg3);
          border-radius: 10px;
          padding: 3px;
          margin-bottom: 20px;
        }
        .type-btn {
          padding: 9px;
          border-radius: 8px;
          background: none;
          border: none;
          color: var(--muted);
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .type-btn.active-income { background: var(--green); color: #0d1a12; }
        .type-btn.active-expense { background: var(--red); color: #1a0a0a; }
        .field-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 8px;
        }
        .amount-input-wrap {
          background: var(--bg3);
          border: 1px solid var(--border);
          border-radius: 12px;
          display: flex;
          align-items: center;
          padding: 0 16px;
          margin-bottom: 16px;
          transition: border-color 0.2s;
        }
        .amount-input-wrap:focus-within {
          border-color: var(--gold);
        }
        .currency-sym {
          font-family: 'DM Serif Display', serif;
          font-size: 22px;
          color: var(--muted);
          margin-right: 6px;
        }
        .amount-input {
          background: none; border: none; outline: none;
          font-family: 'DM Serif Display', serif;
          font-size: 32px;
          color: var(--text);
          width: 100%;
          padding: 14px 0;
        }
        .amount-input::placeholder { color: var(--bg3); filter: brightness(3); }
        .cat-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin-bottom: 16px;
        }
        .cat-btn {
          background: var(--bg3);
          border: 1.5px solid transparent;
          border-radius: 10px;
          padding: 10px 4px;
          cursor: pointer;
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          transition: all 0.15s;
        }
        .cat-btn.selected { border-color: var(--gold); background: rgba(201,168,76,0.1); }
        .cat-btn-emoji { font-size: 20px; }
        .cat-btn-label { font-size: 10px; color: var(--muted); font-family: 'DM Sans', sans-serif; font-weight: 500; text-align: center; }
        .cat-btn.selected .cat-btn-label { color: var(--gold); }
        .text-input {
          width: 100%;
          background: var(--bg3);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 12px 16px;
          color: var(--text);
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          outline: none;
          margin-bottom: 16px;
          transition: border-color 0.2s;
        }
        .text-input:focus { border-color: var(--gold); }
        .date-input {
          width: 100%;
          background: var(--bg3);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 12px 16px;
          color: var(--text);
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          outline: none;
          margin-bottom: 24px;
          transition: border-color 0.2s;
          color-scheme: dark;
        }
        .date-input:focus { border-color: var(--gold); }
        .submit-btn {
          width: 100%;
          background: linear-gradient(135deg, var(--gold), var(--gold2));
          color: #0d0d0f;
          border: none;
          border-radius: 12px;
          padding: 16px;
          font-family: 'DM Sans', sans-serif;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: opacity 0.2s, transform 0.1s;
        }
        .submit-btn:active { transform: scale(0.98); opacity: 0.9; }
        /* TOAST */
        .toast {
          position: fixed;
          bottom: 100px;
          left: 50%; transform: translateX(-50%);
          background: var(--bg3);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 10px 20px;
          border-radius: 100px;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
          animation: toastIn 0.2s ease;
          z-index: 999;
        }
        @keyframes toastIn {
          from { opacity: 0; transform: translateX(-50%) translateY(8px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        .view-all-btn {
          width: 100%;
          background: none;
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 10px;
          color: var(--muted);
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          margin-top: 8px;
          transition: color 0.2s, border-color 0.2s;
        }
        .view-all-btn:hover { color: var(--gold); border-color: var(--gold); }
      `}</style>

      <div className="app">
        {/* HEADER */}
        <div className="header">
          <span className="header-title">
            {view === "dashboard" ? "Mis Finanzas" : view === "add" ? "Nueva entrada" : "Historial"}
          </span>
          {view === "dashboard" && (
            <select className="month-select" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
              {months.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          )}
          {view !== "dashboard" && (
            <button
              onClick={() => setView("dashboard")}
              style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 22 }}
            >×</button>
          )}
        </div>

        {/* DASHBOARD */}
        {view === "dashboard" && (
          <>
            {/* Balance card */}
            <div className="balance-card">
              <div className="balance-label">Balance del mes</div>
              <div className={`balance-amount ${balance < 0 ? "negative" : ""}`}>{fmt(balance)}</div>
              <div className="balance-row">
                <div className="balance-stat">
                  <div className="stat-label inc">Ingresos</div>
                  <div className="stat-value inc">{fmt(totalIncome)}</div>
                </div>
                <div className="balance-stat">
                  <div className="stat-label exp">Gastos</div>
                  <div className="stat-value exp">{fmt(totalExpense)}</div>
                </div>
              </div>
            </div>

            {/* Categories */}
            {expByCategory.length > 0 && (
              <div className="section">
                <div className="section-title">Gastos por categoría</div>
                {expByCategory.map((cat) => (
                  <div key={cat.id} className="cat-item">
                    <span className="cat-emoji">{cat.emoji}</span>
                    <div className="cat-info">
                      <div className="cat-name">{cat.label}</div>
                      <div className="cat-bar-bg">
                        <div className="cat-bar-fill" style={{ width: `${(cat.total / maxCatTotal) * 100}%` }} />
                      </div>
                    </div>
                    <span className="cat-amount">{fmt(cat.total)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Recent transactions */}
            <div className="section">
              <div className="section-title">Movimientos recientes</div>
              {monthTxs.length === 0 ? (
                <div className="empty">Sin movimientos este mes.<br />¡Empieza registrando uno!</div>
              ) : (
                <>
                  {monthTxs.slice(0, 5).map((tx) => (
                    <div key={tx.id} className="tx-item">
                      <div className="tx-emoji">{getCatEmoji(tx.category)}</div>
                      <div className="tx-info">
                        <div className="tx-note">{tx.note}</div>
                        <div className="tx-date">{fmtDate(tx.date)}</div>
                      </div>
                      <span className={`tx-amount ${tx.type}`}>
                        {tx.type === "income" ? "+" : "−"}{fmt(tx.amount)}
                      </span>
                      <button className="tx-del" onClick={() => deleteTransaction(tx.id)}>🗑</button>
                    </div>
                  ))}
                  {monthTxs.length > 5 && (
                    <button className="view-all-btn" onClick={() => setView("history")}>
                      Ver todos ({monthTxs.length}) →
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* ADD FORM */}
        {view === "add" && (
          <div className="form-view">
            <div className="type-toggle">
              <button
                className={`type-btn ${form.type === "expense" ? "active-expense" : ""}`}
                onClick={() => setForm((f) => ({ ...f, type: "expense", category: "food" }))}
              >Gasto</button>
              <button
                className={`type-btn ${form.type === "income" ? "active-income" : ""}`}
                onClick={() => setForm((f) => ({ ...f, type: "income", category: "salary" }))}
              >Ingreso</button>
            </div>

            <div className="field-label">Monto</div>
            <div className="amount-input-wrap">
              <span className="currency-sym">$</span>
              <input
                ref={amountRef}
                className="amount-input"
                type="number"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                inputMode="decimal"
              />
            </div>

            <div className="field-label">Categoría</div>
            <div className="cat-grid">
              {CATEGORIES[form.type].map((cat) => (
                <button
                  key={cat.id}
                  className={`cat-btn ${form.category === cat.id ? "selected" : ""}`}
                  onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                >
                  <span className="cat-btn-emoji">{cat.emoji}</span>
                  <span className="cat-btn-label">{cat.label}</span>
                </button>
              ))}
            </div>

            <div className="field-label">Nota (opcional)</div>
            <input
              className="text-input"
              placeholder="Ej. Almuerzo con cliente"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />

            <div className="field-label">Fecha</div>
            <input
              className="date-input"
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />

            <button className="submit-btn" onClick={addTransaction}>
              Guardar movimiento
            </button>
          </div>
        )}

        {/* HISTORY */}
        {view === "history" && (
          <div className="section" style={{ marginTop: 16 }}>
            {monthTxs.length === 0 ? (
              <div className="empty">Sin movimientos este mes.</div>
            ) : (
              monthTxs.map((tx) => (
                <div key={tx.id} className="tx-item">
                  <div className="tx-emoji">{getCatEmoji(tx.category)}</div>
                  <div className="tx-info">
                    <div className="tx-note">{tx.note}</div>
                    <div className="tx-date">{fmtDate(tx.date)}</div>
                  </div>
                  <span className={`tx-amount ${tx.type}`}>
                    {tx.type === "income" ? "+" : "−"}{fmt(tx.amount)}
                  </span>
                  <button className="tx-del" onClick={() => deleteTransaction(tx.id)}>🗑</button>
                </div>
              ))
            )}
          </div>
        )}

        {/* BOTTOM NAV */}
        <div className="bottom-nav">
          <button className={`nav-btn ${view === "dashboard" ? "active" : ""}`} onClick={() => setView("dashboard")}>
            <span className="nav-icon">◉</span>
            Inicio
          </button>
          <button className="nav-btn add-btn" onClick={() => setView("add")}>
            <div className="add-circle">+</div>
          </button>
          <button className={`nav-btn ${view === "history" ? "active" : ""}`} onClick={() => setView("history")}>
            <span className="nav-icon">☰</span>
            Historial
          </button>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

/* ---- helpers ---- */
function today() {
  return new Date().toISOString().slice(0, 10);
}
function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
function getLastMonths(n) {
  const result = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    result.push({
      value: `${y}-${m}`,
      label: d.toLocaleDateString("es-MX", { month: "long", year: "numeric" }),
    });
    d.setMonth(d.getMonth() - 1);
  }
  return result;
}
function sampleData() {
  const m = currentMonth();
  return [
    { id: 1, type: "income", amount: 18000, category: "salary", note: "Salario abril", date: `${m}-01` },
    { id: 2, type: "expense", amount: 5500, category: "housing", note: "Renta", date: `${m}-02` },
    { id: 3, type: "expense", amount: 1200, category: "food", note: "Súper semanal", date: `${m}-05` },
    { id: 4, type: "expense", amount: 450, category: "transport", note: "Gasolina", date: `${m}-07` },
    { id: 5, type: "expense", amount: 800, category: "entertainment", note: "Netflix + Spotify", date: `${m}-10` },
    { id: 6, type: "income", amount: 3500, category: "freelance", note: "Proyecto web", date: `${m}-12` },
    { id: 7, type: "expense", amount: 320, category: "health", note: "Farmacia", date: `${m}-14` },
  ];
}
