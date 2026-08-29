import { useEffect, useState } from "react";

const partiteRiserva = [
  { id: "r1", casa: "Inter", ospite: "Napoli", golCasa: 2, golOspite: 1, stato: "LIVE", lega: "Serie A", inProgramma: false, data: "", oggi: true, logoCasa: "", logoOspite: "" },
];

const notizieRiserva = [
  { id: "n1", titolo: "Notizie in caricamento...", fonte: "CalcioLive", link: "#", quando: "" },
];

const classificaRiserva = [{ pos: 1, squadra: "Inter", punti: 0, logo: "" }];

const nomiLeghe = ["Tutti", "Serie A", "Premier League", "LaLiga", "Bundesliga", "Ligue 1", "Champions League"];

const legheClassifica = [
  { codice: "ita.1", nome: "Serie A" },
  { codice: "eng.1", nome: "Premier League" },
  { codice: "esp.1", nome: "LaLiga" },
  { codice: "ger.1", nome: "Bundesliga" },
  { codice: "fra.1", nome: "Ligue 1" },
];

const leghePerId: any = {
  "Serie A": "ita.1", "Premier League": "eng.1", "LaLiga": "esp.1",
  "Bundesliga": "ger.1", "Ligue 1": "fra.1", "Champions League": "uefa.champions",
};

const schede = ["🔴 Live", "📅 Calendario", "📊 Classifiche", "⚽ Marcatori", "📰 Notizie"];

function quandoTesto(dataStr: string): string {
  const d = new Date(dataStr);
  if (isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "adesso";
  if (min < 60) return min + " min fa";
  const ore = Math.floor(min / 60);
  if (ore < 24) return ore + " ore fa";
  return Math.floor(ore / 24) + " giorni fa";
}

function eOggi(dataStr: string): boolean {
  const d = new Date(dataStr);
  if (isNaN(d.getTime())) return false;
  const oggi = new Date();
  return d.getFullYear() === oggi.getFullYear() && d.getMonth() === oggi.getMonth() && d.getDate() === oggi.getDate();
}

function traduciEvento(tipo: string): string {
  const t = (tipo || "").toLowerCase();
  if (t.includes("goal") || t.includes("gol")) return "⚽ Gol";
  if (t.includes("yellow")) return "🟨 Ammonizione";
  if (t.includes("red")) return "🟥 Espulsione";
  if (t.includes("substitution") || t.includes("sub")) return "🔄 Sostituzione";
  if (t.includes("penalty")) return "⚽ Rigore";
  if (t.includes("foul")) return "⚠️ Fallo";
  if (t.includes("corner")) return "🚩 Corner";
  if (t.includes("offside")) return "🚫 Fuorigioco";
  return tipo || "Evento";
}

function traduciStato(stato: string): string {
  const s = (stato || "").toUpperCase();
  if (s.includes("FT")) return "Finita";
  if (s.includes("HT")) return "Intervallo";
  if (s === "LIVE") return "LIVE";
  return stato;
}

export default function App() {
  const [partite, setPartite] = useState(partiteRiserva);
  const [notizie, setNotizie] = useState(notizieRiserva);
  const [classifica, setClassifica] = useState(classificaRiserva);
  const [marcatori, setMarcatori] = useState<any[]>([]);
  const [marcatoriStato, setMarcatoriStato] = useState("caricamento");
  const [aggiornato, setAggiornato] = useState(new Date());
  const [filtro, setFiltro] = useState("Tutti");
  const [legaClassifica, setLegaClassifica] = useState("Serie A");
  const [legaMarcatori, setLegaMarcatori] = useState("Serie A");
  const [scheda, setScheda] = useState("🔴 Live");
  const [partitaAperta, setPartitaAperta] = useState<any>(null);
  const [dettaglio, setDettaglio] = useState<any>(null);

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
      const tutteLePartite: any[] = [];

      for (const lega of leghe) {
        try {
          const risposta = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/" + lega.codice + "/scoreboard");
          const dati = await risposta.json();
          const eventi = dati.events || [];
          for (const evento of eventi) {
            const gara = evento.competitions && evento.competitions[0];
            if (!gara) continue;
            const casa = gara.competitors.find((c: any) => c.homeAway === "home");
            const ospite = gara.competitors.find((c: any) => c.homeAway === "away");
            const stato = evento.status && evento.status.type;
            const inProgramma = stato && stato.state === "pre";
            const dataPartita = new Date(evento.date).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
            tutteLePartite.push({
              id: evento.id,
              casa: casa.team.displayName,
              ospite: ospite.team.displayName,
              golCasa: casa.score ? Number(casa.score) : 0,
              golOspite: ospite.score ? Number(ospite.score) : 0,
              stato: stato && stato.state === "in" ? "LIVE" : traduciStato((stato && stato.shortDetail) || ""),
              lega: lega.nome,
              inProgramma: inProgramma,
              data: dataPartita,
              oggi: eOggi(evento.date),
              logoCasa: casa.team.logo || "",
              logoOspite: ospite.team.logo || "",
            });
          }
        } catch (e) {}
      }
      if (tutteLePartite.length > 0) setPartite(tutteLePartite);
    } catch (e) {}

    try {
      const feeds = [
        { url: "https://www.calciomercato.com/rss", fonte: "Calciomercato.com" },
        { url: "https://www.tuttomercatoweb.com/rss", fonte: "TuttoMercatoWeb" },
        { url: "https://www.gonfialarete.com/feed/", fonte: "GonfiaLaRete" },
        { url: "https://www.calcioefinanza.it/feed/", fonte: "Calcio e Finanza" },
        { url: "https://sport.sky.it/rss/sport/calcio.xml", fonte: "Sky Sport" },
      ];
      const tutteLeNotizie: any[] = [];
      for (const feed of feeds) {
        try {
          const risposta = await fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(feed.url));
          const dati = await risposta.json();
          if (dati.status === "ok" && dati.items) {
            dati.items.slice(0, 6).forEach((item: any, i: number) => {
              tutteLeNotizie.push({ id: feed.fonte + i, titolo: item.title, fonte: feed.fonte, link: item.link, quando: item.pubDate ? quandoTesto(item.pubDate) : "" });
            });
          }
        } catch (e) {}
      }
      if (tutteLeNotizie.length > 0) setNotizie(tutteLeNotizie);
    } catch (e) {}

    setAggiornato(new Date());
  }

  async function prendiClassifica() {
    try {
      const lega = legheClassifica.find((l) => l.nome === legaClassifica);
      if (!lega) return;
      const risposta = await fetch("https://site.api.espn.com/apis/v2/sports/soccer/" + lega.codice + "/standings");
      const dati = await risposta.json();
      const gruppi = dati.children && dati.children[0];
      const righe = gruppi && gruppi.standings && gruppi.standings.entries;
      if (!righe) return;
      const nuova = righe.map((riga: any, i: number) => {
        const puntiStat = riga.stats.find((s: any) => s.name === "points");
        return { pos: i + 1, squadra: riga.team.displayName, punti: puntiStat ? Number(puntiStat.value) : 0, logo: riga.team.logos && riga.team.logos[0] ? riga.team.logos[0].href : "" };
      });
      if (nuova.length > 0) setClassifica(nuova);
    } catch (e) {}
  }

  async function prendiMarcatori() {
    setMarcatoriStato("caricamento");
    setMarcatori([]);
    try {
      const lega = legheClassifica.find((l) => l.nome === legaMarcatori);
      if (!lega) return;
      const risposta = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/" + lega.codice + "/standings?level=3");
      // proviamo l'endpoint leaders
      const risp2 = await fetch("https://site.web.api.espn.com/apis/site/v2/sports/soccer/" + lega.codice + "/leaders");
      const dati = await risp2.json();
      const categorie = dati.leaders || (dati.leaders && dati.leaders.categories) || [];
      const lista = Array.isArray(categorie) ? categorie : (categorie.categories || []);
      const catGol = lista.find((c: any) => (c.abbreviation === "G" || c.name === "goals" || (c.displayName || "").toLowerCase().includes("goal")));
      const righe = catGol && catGol.leaders;
      if (righe && righe.length > 0) {
        const nuova = righe.slice(0, 15).map((r: any, i: number) => ({
          pos: i + 1,
          nome: r.athlete ? r.athlete.displayName : "",
          squadra: r.athlete && r.athlete.team ? r.athlete.team.displayName : "",
          gol: r.value ? Number(r.value) : 0,
        }));
        setMarcatori(nuova);
        setMarcatoriStato("ok");
      } else {
        setMarcatoriStato("vuoto");
      }
      void risposta;
    } catch (e) {
      setMarcatoriStato("vuoto");
    }
  }

  async function apriDettaglio(partita: any) {
    setPartitaAperta(partita);
    setDettaglio(null);
    try {
      const codiceLega = leghePerId[partita.lega] || "ita.1";
      const risposta = await fetch("https://site.api.espn.com/apis/site/v2/sports/soccer/" + codiceLega + "/summary?event=" + partita.id);
      const dati = await risposta.json();
      const eventi: any[] = [];
      (dati.keyEvents || []).forEach((ev: any) => {
        eventi.push({
          minuto: ev.clock ? ev.clock.displayValue : "",
          tipo: traduciEvento(ev.type ? ev.type.text : ""),
          testo: ev.text || (ev.athletesInvolved && ev.athletesInvolved[0] ? ev.athletesInvolved[0].displayName : ""),
          squadra: ev.team ? ev.team.displayName : "",
        });
      });
      const formazioni: any[] = [];
      (dati.rosters || []).forEach((roster: any) => {
        const titolari: string[] = [];
        const panchina: string[] = [];
        (roster.roster || []).forEach((g: any) => {
          const nome = g.athlete ? g.athlete.displayName : "";
          if (g.starter) titolari.push(nome); else panchina.push(nome);
        });
        formazioni.push({ squadra: roster.team ? roster.team.displayName : "", titolari, panchina });
      });
      setDettaglio({ eventi, formazioni });
    } catch (e) {
      setDettaglio({ eventi: [], formazioni: [] });
    }
  }

  useEffect(() => {
    prendiDati();
    const timer = setInterval(prendiDati, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { prendiClassifica(); }, [legaClassifica]);
  useEffect(() => { prendiMarcatori(); }, [legaMarcatori]);

  const partiteFiltrate = filtro === "Tutti" ? partite : partite.filter((p) => p.lega === filtro);
  // LIVE = solo partite di oggi, non in programma
  const partiteLive = partiteFiltrate.filter((p) => !p.inProgramma && p.oggi);
  const partiteFuture = partiteFiltrate.filter((p) => p.inProgramma);

  function CardPartita({ p, cliccabile }: any) {
    return (
      <div onClick={cliccabile ? () => apriDettaglio(p) : undefined}
        style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "14px", marginBottom: "12px", cursor: cliccabile ? "pointer" : "default" }}>
        <div style={{ color: "#64748b", fontSize: "12px", marginBottom: "8px" }}>{p.lega}{p.inProgramma ? " · 🕒 " + p.data : ""}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "bold", flex: 1, minWidth: 0 }}>
            {p.logoCasa ? <img src={p.logoCasa} alt="" style={{ width: "26px", height: "26px" }} /> : null}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.casa}</span>
          </span>
          {p.inProgramma
            ? <span style={{ color: "#94a3b8" }}>vs</span>
            : <span style={{ backgroundColor: "#020617", padding: "6px 12px", borderRadius: "8px", fontWeight: "bold", whiteSpace: "nowrap" }}>{p.golCasa} - {p.golOspite}</span>}
          <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "bold", flex: 1, justifyContent: "flex-end", minWidth: 0 }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.ospite}</span>
            {p.logoOspite ? <img src={p.logoOspite} alt="" style={{ width: "26px", height: "26px" }} /> : null}
          </span>
        </div>
        {!p.inProgramma && <div style={{ color: p.stato === "LIVE" ? "#f87171" : "#94a3b8", fontSize: "12px", marginTop: "8px", textAlign: "center" }}>{p.stato} · tocca per dettagli</div>}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "Arial", backgroundColor: "#0f172a", minHeight: "100vh", color: "white" }}>
      <div style={{ backgroundColor: "#020617", padding: "16px 20px", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <img src="/mylogo.png" alt="Logo" style={{ height: "38px" }} />
        <span style={{ fontSize: "20px", fontWeight: "bold" }}>Calcio<span style={{ color: "#34d399" }}>Live</span></span>
        <span style={{ marginLeft: "auto", backgroundColor: "#16a34a", color: "white", padding: "4px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold" }}>
          ● {aggiornato.toLocaleTimeString("it-IT")}
        </span>
      </div>

      <div style={{ padding: "16px 20px" }}>
        <h1 style={{ marginBottom: "4px", fontSize: "24px" }}>Tutto il calcio, sempre aggiornato</h1>
        <p style={{ color: "#94a3b8", marginTop: 0, fontSize: "14px" }}>Dati veri, aggiornati ogni 30 secondi</p>
      </div>

      <div style={{ padding: "0 12px", display: "flex", flexWrap: "wrap", gap: "4px", borderBottom: "1px solid #1e293b" }}>
        {schede.map((s) => (
          <button key={s} onClick={() => setScheda(s)}
            style={{ padding: "10px 12px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "14px", backgroundColor: "transparent", color: scheda === s ? "#34d399" : "#94a3b8", borderBottom: scheda === s ? "3px solid #34d399" : "3px solid transparent" }}>
            {s}
          </button>
        ))}
      </div>

      {(scheda === "🔴 Live" || scheda === "📅 Calendario") && (
        <div style={{ padding: "16px 16px 0 16px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {nomiLeghe.map((nome) => (
            <button key={nome} onClick={() => setFiltro(nome)}
              style={{ padding: "6px 12px", borderRadius: "20px", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: "bold", backgroundColor: filtro === nome ? "#34d399" : "#1e293b", color: filtro === nome ? "#020617" : "white" }}>
              {nome}
            </button>
          ))}
        </div>
      )}

      {scheda === "🔴 Live" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ color: "#34d399" }}>🔴 Partite di oggi</h2>
          {partiteLive.length === 0 && <p style={{ color: "#94a3b8" }}>Nessuna partita in diretta o giocata oggi per questo campionato.</p>}
          {partiteLive.map((p) => <CardPartita key={p.id} p={p} cliccabile={true} />)}
        </div>
      )}

      {scheda === "📅 Calendario" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ color: "#34d399" }}>📅 Calendario prossime partite</h2>
          {partiteFuture.length === 0 && <p style={{ color: "#94a3b8" }}>Nessuna partita in programma trovata al momento.</p>}
          {partiteFuture.map((p) => <CardPartita key={p.id} p={p} cliccabile={false} />)}
        </div>
      )}

      {scheda === "📊 Classifiche" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ color: "#34d399" }}>📊 Classifica</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
            {legheClassifica.map((l) => (
              <button key={l.nome} onClick={() => setLegaClassifica(l.nome)}
                style={{ padding: "6px 10px", borderRadius: "16px", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: "bold", backgroundColor: legaClassifica === l.nome ? "#34d399" : "#1e293b", color: legaClassifica === l.nome ? "#020617" : "white" }}>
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

      {scheda === "⚽ Marcatori" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ color: "#34d399" }}>⚽ Migliori marcatori</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
            {legheClassifica.map((l) => (
              <button key={l.nome} onClick={() => setLegaMarcatori(l.nome)}
                style={{ padding: "6px 10px", borderRadius: "16px", border: "none", cursor: "pointer", fontSize: "12px", fontWeight: "bold", backgroundColor: legaMarcatori === l.nome ? "#34d399" : "#1e293b", color: legaMarcatori === l.nome ? "#020617" : "white" }}>
                {l.nome}
              </button>
            ))}
          </div>
          <div style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "10px" }}>
            {marcatoriStato === "caricamento" && <p style={{ color: "#94a3b8", padding: "6px" }}>Caricamento marcatori...</p>}
            {marcatoriStato === "vuoto" && <p style={{ color: "#94a3b8", padding: "6px" }}>Classifica marcatori non disponibile per questo campionato al momento.</p>}
            {marcatoriStato === "ok" && marcatori.map((m) => (
              <div key={m.pos} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 6px", borderBottom: "1px solid #334155" }}>
                <span style={{ width: "24px", color: "#64748b", fontWeight: "bold" }}>{m.pos}</span>
                <span style={{ flex: 1 }}>{m.nome} <span style={{ color: "#64748b", fontSize: "12px" }}>{m.squadra}</span></span>
                <span style={{ fontWeight: "bold", color: "#34d399" }}>{m.gol} ⚽</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {scheda === "📰 Notizie" && (
        <div style={{ padding: "16px" }}>
          <h2 style={{ color: "#34d399" }}>📰 Ultime notizie dai giornali italiani</h2>
          {notizie.map((n) => (
            <a key={n.id} href={n.link} target="_blank" style={{ textDecoration: "none" }}>
              <div style={{ backgroundColor: "#1e293b", borderRadius: "12px", padding: "14px", marginBottom: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ color: "#34d399", fontSize: "12px", fontWeight: "bold" }}>{n.fonte}</span>
                  <span style={{ color: "#64748b", fontSize: "12px" }}>{n.quando}</span>
                </div>
                <h3 style={{ margin: "6px 0", color: "white", fontSize: "16px" }}>{n.titolo}</h3>
              </div>
            </a>
          ))}
        </div>
      )}

      {partitaAperta && (
        <div onClick={() => setPartitaAperta(null)}
          style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 100 }}>
          <div onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: "#0f172a", borderRadius: "16px", padding: "20px", maxWidth: "600px", width: "100%", maxHeight: "85vh", overflowY: "auto", border: "1px solid #334155" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, color: "#34d399", fontSize: "18px" }}>{partitaAperta.casa} {partitaAperta.golCasa} - {partitaAperta.golOspite} {partitaAperta.ospite}</h2>
              <button onClick={() => setPartitaAperta(null)} style={{ background: "none", border: "none", color: "white", fontSize: "26px", cursor: "pointer" }}>×</button>
            </div>
            <p style={{ color: "#94a3b8", marginTop: "4px" }}>{partitaAperta.lega} · {partitaAperta.stato}</p>
            {!dettaglio && <p style={{ color: "#94a3b8" }}>Caricamento dettagli...</p>}
            {dettaglio && (
              <>
                <h3 style={{ color: "#34d399", marginTop: "20px" }}>Eventi (gol, cartellini, cambi)</h3>
                {dettaglio.eventi.length === 0 && <p style={{ color: "#94a3b8" }}>Nessun evento disponibile per questa partita.</p>}
                {dettaglio.eventi.map((ev: any, i: number) => (
                  <div key={i} style={{ display: "flex", gap: "10px", padding: "6px 0", borderBottom: "1px solid #1e293b", fontSize: "14px" }}>
                    <span style={{ color: "#64748b", width: "40px" }}>{ev.minuto}</span>
                    <span style={{ flex: 1 }}>{ev.tipo}: {ev.testo}</span>
                    <span style={{ color: "#94a3b8", fontSize: "12px" }}>{ev.squadra}</span>
                  </div>
                ))}
                <h3 style={{ color: "#34d399", marginTop: "20px" }}>👥 Formazioni</h3>
                {dettaglio.formazioni.length === 0 && <p style={{ color: "#94a3b8" }}>Formazioni non ancora disponibili per questa partita.</p>}
                {dettaglio.formazioni.map((f: any, i: number) => (
                  <div key={i} style={{ marginBottom: "16px" }}>
                    <p style={{ fontWeight: "bold", color: "white" }}>{f.squadra}</p>
                    <p style={{ color: "#94a3b8", fontSize: "13px", margin: "4px 0" }}><b>Titolari:</b> {f.titolari.join(", ") || "—"}</p>
                    <p style={{ color: "#64748b", fontSize: "13px", margin: "4px 0" }}><b>Panchina:</b> {f.panchina.join(", ") || "—"}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      <div style={{ backgroundColor: "#020617", padding: "20px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
        © 2026 CalcioLive · Sito gratuito · Aggiornamento automatico ⚽
      </div>
    </div>
  );
}