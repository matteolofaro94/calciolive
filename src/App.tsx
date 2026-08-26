import { useEffect, useState } from "react";

const partiteRiserva = [
  { id: "r1", casa: "Inter", ospite: "Napoli", golCasa: 2, golOspite: 1, stato: "LIVE", lega: "Serie A", inProgramma: false, data: "", logoCasa: "", logoOspite: "" },
  { id: "r2", casa: "Milan", ospite: "Juventus", golCasa: 0, golOspite: 0, stato: "LIVE", lega: "Serie A", inProgramma: false, data: "", logoCasa: "", logoOspite: "" },
];

const notizieRiserva = [
  { id: "n1", titolo: "Colpo di mercato in arrivo", fonte: "Calciomercato", link: "#" },
  { id: "n2", titolo: "Nuovi investimenti societari", fonte: "News", link: "#" },
];

const classificaRiserva = [
  { pos: 1, squadra: "Inter", punti: 0, logo: "" },
  { pos: 2, squadra: "Napoli", punti: 0, logo: "" },
];

const nomiLeghe = ["Tutti", "Serie A", "Premier League", "LaLiga", "Bundesliga", "Ligue 1", "Champions League"];

const legheClassifica = [
  { codice: "ita.1", nome: "Serie A" },
  { codice: "eng.1", nome: "Premier League" },
  { codice: "esp.1", nome: "LaLiga" },
  { codice: "ger.1", nome: "Bundesliga" },
  { codice: "fra.1", nome: "Ligue 1" },
];

const schede = ["🔴 Live", "📅 Calendario", "📊 Classifiche", "📰 Notizie"];

export default function App() {
  const [partite, setPartite] = useState(partiteRiserva);
  const [notizie, setNotizie] = useState(notizieRiserva);
  const [classifica, setClassifica] = useState(classificaRiserva);
  const [aggiornato, setAggiornato] = useState(new Date());
  const [filtro, setFiltro] = useState("Tutti");
  const [legaClassifica, setLegaClassifica] = useState("Serie A");
  const [scheda, setScheda] = useState("🔴 Live");

  async function prendiDati() {
    try {
      const leghe = [
        { codice: "ita.1", nome: "Serie A" },
        { codice: "eng.1", nome: "Premier League" },
        { codice: "esp.1", nome: "LaLiga" },
        { codice: "ger.1", nome: "Bundesliga" },
        { codice: "fra.1", nome: "Ligue 1" },
        { codice: "uefa.champions", nome: "Champions League" },
      ];
      const tutteLePartite: typeof partiteRiserva = [];

      for (const lega of leghe) {
        try {
          const risposta = await fetch(
            "https://site.api.espn.com/apis/site/v2/sports/soccer/" + lega.codice + "/scoreboard"
          );
          const dati = await risposta.json();
          const eventi = dati.events || [];

          for (const evento of eventi) {
            const gara = evento.competitions && evento.competitions[0];
            if (!gara) continue;
            const casa = gara.competitors.find((c: any) => c.homeAway === "home");
            const ospite = gara.competitors.find((c: any) => c.homeAway === "away");
            const stato = evento.status && evento.status.type;
            const inProgramma = stato && stato.state === "pre";

            const dataPartita = new Date(evento.date).toLocaleString("it-IT", {
              day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
            });

            tutteLePartite.push({
              id: evento.id,
              casa: casa.team.displayName,
              ospite: ospite.team.displayName,
              golCasa: casa.score ? Number(casa.score) : 0,
              golOspite: ospite.score ? Number(ospite.score) : 0,
              stato: stato && stato.state === "in" ? "LIVE" : (stato && stato.shortDetail) || "",
              lega: lega.nome,
              inProgramma: inProgramma,
              data: dataPartita,
              logoCasa: casa.team.logo || "",
              logoOspite: ospite.team.logo || "",
            });
          }
        } catch (e) {}
      }

      if (tutteLePartite.length > 0) {
        setPartite(tutteLePartite);
      }
    } catch (e) {}

    try {
      const feeds = [
        "https://feeds.footballco.com/calcio/",
        "https://www.football-italia.net/feed",
      ];
      const tutteLeNotizie: typeof notizieRiserva = [];

      for (const feedUrl of feeds) {
        try {
          const risposta = await fetch(
            "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(feedUrl)
          );
          const dati = await risposta.json();
          if (dati.status === "ok" && dati.items) {
            dati.items.slice(0, 10).forEach((item: any, i: number) => {
              tutteLeNotizie.push({
                id: feedUrl + i,
                titolo: item.title,
                fonte: (dati.feed && dati.feed.title) || "Notizie",
                link: item.link,
              });
            });
          }
        } catch (e) {}
      }

      if (tutteLeNotizie.length > 0) {
        setNotizie(tutteLeNotizie);
      }
    } catch (e) {}

    setAggiornato(new Date());
  }

  async function prendiClassifica() {
    try {
      const lega = legheClassifica.find((l) => l.nome === legaClassifica);
      if (!lega) return;
      const risposta = await fetch(
        "https://site.api.espn.com/apis/v2/sports/soccer/" + lega.codice + "/standings"
      );
      const dati = await risposta.json();
      const gruppi = dati.children && dati.children[0];
      const righe = gruppi && gruppi.standings && gruppi.standings.entries;
      if (!righe) return;

      const nuovaClassifica = righe.map((riga: any, i: number) => {
        const puntiStat = riga.stats.find((s: any) => s.name === "points");
        return {
          pos: i + 1,
          squadra: riga.team.displayName,
          punti: puntiStat ? Number(puntiStat.value) : 0,
          logo: riga.team.logos && riga.team.logos[0] ? riga.team.logos[0].href : "",
        };
      });

      if (nuovaClassifica.length > 0) {
        setClassifica(nuovaClassifica);
      }
    } catch (e) {}
  }

  useEffect(() => {
    prendiDati();
    const timer = setInterval(prendiDati, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    prendiClassifica();
  }, [legaClassifica]);

  const partiteFiltrate = filtro === "Tutti" ? partite : partite.filter((p) => p.lega === filtro);
  const partiteLive = partiteFiltrate.filter((p) => !p.inProgramma);
  const partiteFuture = partiteFiltrate.filter((p) => p.inProgramma);

  return (
    <div style={{ fontFamily: "Arial", backgroundColor: "#0f172a", minHeight: "100vh", color: "white" }}>

      <div style={{ backgroundColor: "#020617", padding: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
        <img src="/mylogo.png" alt="Logo" style={{ height: "40px" }} />
        <span style={{ fontSize: "22px", fontWeight: "bold" }}>
          Calcio<span style={{ color: "#34d399" }}>Live</span>
        </span>
        <span style={{ marginLeft: "auto", backgroundColor: "#16a34a", color: "white", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold" }}>
          ● AGGIORNATO: {aggiornato.toLocaleTimeString("it-IT")}
        </span>
      </div>

      <div style={{ padding: "20px 30px" }}>
        <h1 style={{ marginBottom: "4px" }}>Tutto il calcio, sempre aggiornato</h1>
        <p style={{ color: "#94a3b8", marginTop: 0 }}>Dati veri, aggiornati automaticamente ogni 30 secondi</p>
      </div>

      <div style={{ padding: "0 30px", display: "flex", flexWrap: "wrap", gap: "8px", borderBottom: "1px solid #1e293b" }}>
        {schede.map((s) => (
          <button
            key={s}
            onClick={() => setScheda(s)}
            style={{
              padding: "12px 18px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "15px",
              backgroundColor: "transparent",
              color: scheda === s ? "#34d399" : "#94a3b8",
              borderBottom: scheda === s ? "3px solid #34d399" : "3px solid transparent",
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {(scheda === "🔴 Live" || scheda === "📅 Calendario") && (
        <div style={{ padding: "16px 30px 0 30px", display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {nomiLeghe.map((nome) => (
            <button
              key={nome}
              onClick={() => setFiltro(nome)}
              style={{
                padding: "6px 14px", borderRadius: "20px", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: "bold",
                backgroundColor: filtro === nome ? "#34d399" : "#1e293b",
                color: filtro === nome ? "#020617" : "white",
              }}
            >
              {nome}
            </button>
          ))}
        </div>
      )}

      {scheda === "🔴 Live" && (
        <div style={{ padding: "20px 30px 40px 30px" }}>
          <h2 style={{ color: "#34d399" }}>🔴 Risultati in diretta</h2>
          {partiteLive.length === 0 && (
            <p style={{ color: "#94a3b8" }}>Nessun risultato per questo campionato al momento.</p>
          )}
          {partiteLive.map((p) => (
            <div key={p.id} style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "16px", marginBottom: "12px" }}>
              <div style={{ color: "#64748b", fontSize: "12px", marginBottom: "8px" }}>{p.lega}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold", flex: 1 }}>
                  {p.logoCasa ? <img src={p.logoCasa} alt="" style={{ width: "28px", height: "28px" }} /> : null}
                  {p.casa}
                </span>
                <span style={{ backgroundColor: "#020617", padding: "6px 14px", borderRadius: "8px", fontWeight: "bold" }}>{p.golCasa} - {p.golOspite}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold", flex: 1, justifyContent: "flex-end" }}>
                  {p.ospite}
                  {p.logoOspite ? <img src={p.logoOspite} alt="" style={{ width: "28px", height: "28px" }} /> : null}
                </span>
              </div>
              <div style={{ color: p.stato === "LIVE" ? "#f87171" : "#94a3b8", fontSize: "12px", marginTop: "8px", textAlign: "center" }}>{p.stato}</div>
            </div>
          ))}
        </div>
      )}

      {scheda === "📅 Calendario" && (
        <div style={{ padding: "20px 30px 40px 30px" }}>
          <h2 style={{ color: "#34d399" }}>📅 Calendario prossime partite</h2>
          {partiteFuture.length === 0 && (
            <p style={{ color: "#94a3b8" }}>Nessuna partita in programma trovata al momento.</p>
          )}
          {partiteFuture.map((p) => (
            <div key={p.id} style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "16px", marginBottom: "12px" }}>
              <div style={{ color: "#64748b", fontSize: "12px", marginBottom: "8px" }}>{p.lega} · 🕒 {p.data}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold", flex: 1 }}>
                  {p.logoCasa ? <img src={p.logoCasa} alt="" style={{ width: "28px", height: "28px" }} /> : null}
                  {p.casa}
                </span>
                <span style={{ color: "#94a3b8" }}>vs</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold", flex: 1, justifyContent: "flex-end" }}>
                  {p.ospite}
                  {p.logoOspite ? <img src={p.logoOspite} alt="" style={{ width: "28px", height: "28px" }} /> : null}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {scheda === "📊 Classifiche" && (
        <div style={{ padding: "20px 30px 40px 30px" }}>
          <h2 style={{ color: "#34d399" }}>📊 Classifica</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
            {legheClassifica.map((l) => (
              <button
                key={l.nome}
                onClick={() => setLegaClassifica(l.nome)}
                style={{
                  padding: "6px 12px", borderRadius: "16px", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: "bold",
                  backgroundColor: legaClassifica === l.nome ? "#34d399" : "#1e293b",
                  color: legaClassifica === l.nome ? "#020617" : "white",
                }}
              >
                {l.nome}
              </button>
            ))}
          </div>
          <div style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "10px" }}>
            {classifica.map((c) => (
              <div key={c.pos} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 6px", borderBottom: "1px solid #334155" }}>
                <span style={{ width: "24px", color: "#64748b", fontWeight: "bold" }}>{c.pos}</span>
                {c.logo ? <img src={c.logo} alt="" style={{ width: "24px", height: "24px" }} /> : null}
                <span style={{ flex: 1 }}>{c.squadra}</span>
                <span style={{ fontWeight: "bold", color: "#34d399" }}>{c.punti} pt</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {scheda === "📰 Notizie" && (
        <div style={{ padding: "20px 30px 40px 30px" }}>
          <h2 style={{ color: "#34d399" }}>📰 Ultime notizie (mercato e società)</h2>
          {notizie.map((n) => (
            <a key={n.id} href={n.link} target="_blank" style={{ textDecoration: "none" }}>
              <div style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "16px", marginBottom: "12px" }}>
                <span style={{ color: "#34d399", fontSize: "12px", fontWeight: "bold" }}>{n.fonte}</span>
                <h3 style={{ margin: "6px 0", color: "white" }}>{n.titolo}</h3>
              </div>
            </a>
          ))}
        </div>
      )}

      <div style={{ backgroundColor: "#020617", padding: "20px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
        © 2026 CalcioLive · Sito gratuito · Aggiornamento automatico ⚽
      </div>

    </div>
  );
}