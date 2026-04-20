import { useState } from "react";
import Footer from "./footer";
import img from "../assets/e-Wallet-logo.avif";
import { getbeneficiaries, findbeneficiarieByid, finduserbyaccount } from "../database.js";
import "@fortawesome/fontawesome-free/css/all.min.css";

// ═══════════════════════════════════════════════
//  FONCTIONS TRANSFERT
// ═══════════════════════════════════════════════

function checkUser(numcompte) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const destinataire = finduserbyaccount(numcompte);
      if (destinataire) resolve(destinataire);
      else reject("Destinataire introuvable.");
    }, 2000);
  });
}

function checkSolde(expediteur, amount) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (expediteur.wallet.balance >= amount) resolve("Solde suffisant");
      else reject("Solde insuffisant pour effectuer ce transfert.");
    }, 1000);
  });
}

function updateSolde(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      expediteur.wallet.balance -= amount;
      destinataire.wallet.balance += amount;
      resolve("Solde mis à jour");
    }, 200);
  });
}

function addtransactions(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const dateStr = new Date().toLocaleDateString("fr-FR");
      const debit  = { id: Date.now(),     type: "debit",  amount, date: dateStr, from: expediteur.name, to: destinataire.name, status: "succes" };
      const credit = { id: Date.now() + 1, type: "credit", amount, date: dateStr, from: expediteur.name, to: destinataire.name, status: "succes" };
      expediteur.wallet.transactions.push(debit);
      destinataire.wallet.transactions.push(credit);
      resolve("Transaction enregistrée");
    }, 300);
  });
}

async function transfer(expediteur, numcompte, amount) {
  const destinataire = await checkUser(numcompte);
  await checkSolde(expediteur, amount);
  await updateSolde(expediteur, destinataire, amount);
  await addtransactions(expediteur, destinataire, amount);
}

// ═══════════════════════════════════════════════
//  FONCTIONS RECHARGE
// ═══════════════════════════════════════════════

const TOPUP_MIN = 10;
const TOPUP_MAX = 5000;

function validateCard(utilisateur, numcarte) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const card = utilisateur.wallet.cards.find((c) => String(c.numcards) === String(numcarte));
      if (!card) return reject("Carte introuvable ou n'appartient pas à votre compte.");
      const expiryDate = new Date(card.expiry);
      const today = new Date();
      today.setDate(1);
      today.setHours(0, 0, 0, 0);
      if (expiryDate < today) return reject(`La carte **** ${String(numcarte).slice(-4)} est expirée.`);
      resolve(card);
    }, 400);
  });
}

function validateAmount(amount) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!amount || isNaN(amount)) return reject("Montant invalide.");
      if (amount <= 0)              return reject("Le montant doit être supérieur à zéro.");
      if (amount < TOPUP_MIN)       return reject(`Montant minimum : ${TOPUP_MIN} MAD.`);
      if (amount > TOPUP_MAX)       return reject(`Montant maximum : ${TOPUP_MAX} MAD.`);
      resolve(amount);
    }, 300);
  });
}

function updateWalletBalance(utilisateur, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      utilisateur.wallet.balance += amount;
      resolve("Solde mis à jour.");
    }, 300);
  });
}

function saveTopupTransaction(utilisateur, card, amount, txStatus = "success") {
  return new Promise((resolve) => {
    setTimeout(() => {
      utilisateur.wallet.transactions.push({
        id: Date.now(), type: "RECHARGE", status: txStatus, amount,
        date: new Date().toLocaleDateString("fr-FR"),
        from: `${card.type} **** ${String(card.numcards).slice(-4)}`,
      });
      resolve();
    }, 200);
  });
}

async function topup(utilisateur, numcarte, amount) {
  const validatedCard = await validateCard(utilisateur, numcarte);
  await validateAmount(amount);
  await updateWalletBalance(utilisateur, amount);
  await saveTopupTransaction(utilisateur, validatedCard, amount, "success");
}

// ═══════════════════════════════════════════════
//  COMPOSANT DASHBOARD
// ═══════════════════════════════════════════════

function Dashboard({ user }) {
  const [showTransfer, setShowTransfer] = useState(false);
  const [showTopup,    setShowTopup]    = useState(false);
  const [refreshKey,   setRefreshKey]   = useState(0);

  // États transfert
  const [transferBeneficiaryId, setTransferBeneficiaryId] = useState("");
  const [transferSourceCard,    setTransferSourceCard]    = useState("");
  const [transferAmount,        setTransferAmount]        = useState("");
  const [transferStatus,        setTransferStatus]        = useState(null);
  const [transferMessage,       setTransferMessage]       = useState("");

  // États recharge
  const [topupCard,    setTopupCard]    = useState("");
  const [topupAmount,  setTopupAmount]  = useState("");
  const [topupStatus,  setTopupStatus]  = useState(null);
  const [topupMessage, setTopupMessage] = useState("");

  const income      = user?.wallet?.transactions?.filter((t) => t.type === "credit")?.reduce((s, t) => s + t.amount, 0) || 0;
  const expenses    = user?.wallet?.transactions?.filter((t) => t.type === "debit")?.reduce((s, t) => s + t.amount, 0) || 0;
  const activeCards = user?.wallet?.cards?.length || 0;
  const beneficiaries = getbeneficiaries(user.id);

  // ── Handlers transfert ──────────────────────

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferBeneficiaryId || !transferSourceCard || !transferAmount) {
      setTransferStatus("error"); setTransferMessage("Veuillez remplir tous les champs."); return;
    }
    const amount = Number(transferAmount);
    if (amount <= 0) {
      setTransferStatus("error"); setTransferMessage("Le montant doit être supérieur à zéro."); return;
    }
    setTransferStatus("loading"); setTransferMessage("Traitement en cours...");
    try {
      const beneficiaryAccount = findbeneficiarieByid(user.id, transferBeneficiaryId).account;
      await transfer(user, beneficiaryAccount, amount);
      setTransferStatus("success"); setTransferMessage(`Transfert de ${amount} MAD effectué avec succès !`);
      setRefreshKey((k) => k + 1);
      setTimeout(() => closeTransfer(), 2000);
    } catch (error) {
      setTransferStatus("error"); setTransferMessage(typeof error === "string" ? error : "Une erreur est survenue.");
    }
  };

  const closeTransfer = () => {
    setShowTransfer(false);
    setTransferBeneficiaryId(""); setTransferSourceCard(""); setTransferAmount("");
    setTransferStatus(null); setTransferMessage("");
  };

  // ── Handlers recharge ───────────────────────

  const handleTopupSubmit = async (e) => {
    e.preventDefault();
    if (!topupCard || !topupAmount) {
      setTopupStatus("error"); setTopupMessage("Veuillez sélectionner une carte et saisir un montant."); return;
    }
    const amount = Number(topupAmount);
    setTopupStatus("loading"); setTopupMessage("Validation en cours...");
    try {
      await topup(user, topupCard, amount);
      setTopupStatus("success"); setTopupMessage(`Recharge de ${amount} MAD effectuée avec succès !`);
      setRefreshKey((k) => k + 1);
      setTimeout(() => closeTopup(), 2000);
    } catch (error) {
      const card = user.wallet.cards.find((c) => String(c.numcards) === String(topupCard));
      if (card) { saveTopupTransaction(user, card, amount, "failed"); setRefreshKey((k) => k + 1); }
      setTopupStatus("error"); setTopupMessage(typeof error === "string" ? error : "Une erreur est survenue.");
    }
  };

  const closeTopup = () => {
    setShowTopup(false);
    setTopupCard(""); setTopupAmount("");
    setTopupStatus(null); setTopupMessage("");
  };

  // ── Badge message ────────────────────────────

  const MessageBadge = ({ status, message }) => {
    if (!message) return null;
    const styles = {
      loading: { background: "#e3f2fd", color: "#1565c0" },
      success: { background: "#e8f5e8", color: "#2e7d32" },
      error:   { background: "#ffebee", color: "#c62828" },
    };
    return (
      <div style={{ padding: "10px 14px", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 500, marginBottom: "0.5rem", ...styles[status] }}>
        {status === "loading" && <i className="fas fa-spinner fa-spin" style={{ marginRight: 8 }}></i>}
        {status === "success" && <i className="fas fa-check-circle"   style={{ marginRight: 8 }}></i>}
        {status === "error"   && <i className="fas fa-exclamation-circle" style={{ marginRight: 8 }}></i>}
        {message}
      </div>
    );
  };

  const overlayStyle = (visible) => ({
    display:         visible ? "flex" : "none",
    position:        "fixed",
    inset:           0,
    width:           "100%",
    height:          "100%",
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex:          1000,
    justifyContent:  "center",
    alignItems:      "center",
    padding:         "1rem",
  });

  // Bouton ✕ positionné en absolu dans le coin haut-droit de la boîte
  const closeBtnStyle = {
    position:     "absolute",
    top:          "12px",
    right:        "14px",
    background:   "none",
    border:       "none",
    cursor:       "pointer",
    fontSize:     "1.1rem",
    color:        "#888",
    padding:      "4px 6px",
    borderRadius: "50%",
    lineHeight:   1,
    zIndex:       10,
  };

  // ════════════════════════════════════════════
  return (
    <>
      {/* Header */}
      <header>
        <nav className="navbar">
          <a href="index.html" className="logo"><img src={img} alt="Logo E-Wallet" /></a>
          <ul className="nav-links"></ul>
        </nav>
      </header>

      {/* Main */}
      <main className="dashboard-main">
        <div className="dashboard-container">

          {/* Sidebar */}
          <aside className="dashboard-sidebar">
            <nav className="sidebar-nav">
              <ul>
                <li className="active"><a href="#overview"><i className="fas fa-home"></i><span>Vue d'ensemble</span></a></li>
                <li><a href="#transactions"><i className="fas fa-exchange-alt"></i><span>Transactions</span></a></li>
                <li><a href="#cards"><i className="fas fa-credit-card"></i><span>Mes cartes</span></a></li>
                <li><a href="#transfers"><i className="fas fa-paper-plane"></i><span>Transferts</span></a></li>
                <li className="separator"></li>
                <li><a href="#support"><i className="fas fa-headset"></i><span>Aide & Support</span></a></li>
              </ul>
            </nav>
          </aside>

          {/* Content */}
          <div className="dashboard-content">
            <section id="overview" className="dashboard-section active">

              <div className="section-header">
                <h2><span>Bonjour, {user?.name} !</span></h2>
                <p>{new Date().toLocaleDateString("fr-FR")}</p>
              </div>

              <div className="summary-cards">
                <div className="summary-card">
                  <div className="card-icon blue"><i className="fas fa-wallet"></i></div>
                  <div className="card-details"><span>Solde disponible</span><span>{user?.wallet?.balance} {user?.wallet?.currency}</span></div>
                </div>
                <div className="summary-card">
                  <div className="card-icon green"><i className="fas fa-arrow-up"></i></div>
                  <div className="card-details"><span>Revenus</span><span>{income} MAD</span></div>
                </div>
                <div className="summary-card">
                  <div className="card-icon red"><i className="fas fa-arrow-down"></i></div>
                  <div className="card-details"><span>Dépenses</span><span>{expenses} MAD</span></div>
                </div>
                <div className="summary-card">
                  <div className="card-icon purple"><i className="fas fa-credit-card"></i></div>
                  <div className="card-details"><span>Cartes actives</span><span>{activeCards}</span></div>
                </div>
              </div>

              <div className="quick-actions">
                <h3>Actions rapides</h3>
                <div className="action-buttons">
                  <button className="action-btn" onClick={() => setShowTransfer(true)}>
                    <i className="fas fa-paper-plane"></i> Transférer
                  </button>
                  <button className="action-btn" onClick={() => setShowTopup(true)}>
                    <i className="fas fa-plus-circle"></i> Recharger
                  </button>
                  <button className="action-btn">
                    <i className="fas fa-hand-holding-usd"></i> Demander
                  </button>
                </div>
              </div>

              <div className="recent-transactions">
                <div className="section-header"><h3>Transactions récentes</h3></div>
                <div className="transactions-list">
                  {[...(user?.wallet?.transactions || [])].reverse().map((t) => (
                    <div key={t.id} className="transaction-item">
                      <div className={`transaction-icon ${t.type === "credit" ? "credit" : "debit"}`}>
                        <i className={`fas ${t.type === "credit" ? "fa-arrow-down" : "fa-arrow-up"}`}></i>
                      </div>
                      <div className="transaction-details">
                        <span className="transaction-name">{t.type === "credit" ? `De : ${t.from}` : `À : ${t.to}`}</span>
                        <span className="transaction-date">{t.date}</span>
                      </div>
                      <span className={`transaction-amount ${t.type === "credit" ? "credit" : "debit"}`}>
                        {t.type === "credit" ? "+" : "-"}{t.amount} MAD
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </section>
          </div>
        </div>
      </main>

      {/* ══════════════════════════════════════
          POPUP TRANSFERT
      ══════════════════════════════════════ */}
      <div
        id="transferPopup"
        style={overlayStyle(showTransfer)}
        onClick={(e) => e.target === e.currentTarget && closeTransfer()}
      >
        {/* position: relative → le bouton ✕ absolu se place dans cette boîte */}
        <div className="popup-content" style={{ position: "relative" }}>

          {/* ✕ en haut à droite DANS la boîte de dialogue */}
          <button
            style={closeBtnStyle}
            onClick={closeTransfer}
            disabled={transferStatus === "loading"}
            title="Fermer"
          >
            <i className="fas fa-times"></i>
          </button>

          <div className="popup-header">
            <h2>Effectuer un transfert</h2>
          </div>

          <div className="popup-body">
            <form onSubmit={handleTransferSubmit} className="transfer-form">

              <div className="form-group">
                <label>Bénéficiaire</label>
                <select value={transferBeneficiaryId} onChange={(e) => setTransferBeneficiaryId(e.target.value)} disabled={transferStatus === "loading"}>
                  <option value="" disabled>Choisir un bénéficiaire</option>
                  {beneficiaries.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>Carte source</label>
                <select value={transferSourceCard} onChange={(e) => setTransferSourceCard(e.target.value)} disabled={transferStatus === "loading"}>
                  <option value="" disabled>Choisir une carte</option>
                  {user.wallet.cards.map((card) => (
                    <option key={card.numcards} value={card.numcards}>
                      {card.type} **** {String(card.numcards).slice(-4)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Montant</label>
                <div className="amount-input">
                  <input
                    type="number"
                    placeholder="0.00"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    min="1"
                    disabled={transferStatus === "loading"}
                  />
                  <span className="currency">MAD</span>
                </div>
              </div>

              <MessageBadge status={transferStatus} message={transferMessage} />

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={closeTransfer} disabled={transferStatus === "loading"}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={transferStatus === "loading" || transferStatus === "success"}>
                  {transferStatus === "loading"
                    ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Traitement...</>
                    : <><i className="fas fa-paper-plane" style={{ marginRight: 6 }}></i>Transférer</>}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          POPUP RECHARGE
      ══════════════════════════════════════ */}
      <div
        id="topupPopup"
        style={overlayStyle(showTopup)}
        onClick={(e) => e.target === e.currentTarget && closeTopup()}
      >
        {/* position: relative → le bouton ✕ absolu se place dans cette boîte */}
        <div className="popup-content" style={{ position: "relative" }}>

          {/* ✕ en haut à droite DANS la boîte de dialogue */}
          <button
            style={closeBtnStyle}
            onClick={closeTopup}
            disabled={topupStatus === "loading"}
            title="Fermer"
          >
            <i className="fas fa-times"></i>
          </button>

          <div className="popup-header">
            <h2>Recharger</h2>
          </div>

          <div className="popup-body">
            <form onSubmit={handleTopupSubmit} className="transfer-form">

              <div className="form-group">
                <label>Moyen de paiement</label>
                <select value={topupCard} onChange={(e) => setTopupCard(e.target.value)} disabled={topupStatus === "loading"}>
                  <option value="" disabled>Sélectionner une carte</option>
                  {user.wallet.cards.map((card) => (
                    <option key={card.numcards} value={card.numcards}>
                      {card.type} **** {String(card.numcards).slice(-4)} — Exp: {card.expiry}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Montant ({TOPUP_MIN}–{TOPUP_MAX} MAD)</label>
                <div className="amount-input">
                  <input
                    type="number"
                    placeholder="0.00"
                    value={topupAmount}
                    onChange={(e) => setTopupAmount(e.target.value)}
                    min={TOPUP_MIN}
                    max={TOPUP_MAX}
                    disabled={topupStatus === "loading"}
                  />
                  <span className="currency">MAD</span>
                </div>
              </div>

              <MessageBadge status={topupStatus} message={topupMessage} />

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={closeTopup} disabled={topupStatus === "loading"}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={topupStatus === "loading" || topupStatus === "success"}>
                  {topupStatus === "loading"
                    ? <><i className="fas fa-spinner fa-spin" style={{ marginRight: 6 }}></i>Traitement...</>
                    : <><i className="fas fa-plus-circle" style={{ marginRight: 6 }}></i>Recharger</>}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default Dashboard;