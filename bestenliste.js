// Ranks the Lokale by the rating Leistungsbot puts into the calendar entries.
// Uses getLeistungstage() from map.js, which has to be loaded first.
const BESTENLISTE_PLAETZE = 10;

function rankLokale(leistungstage) {
    // A Lokal we went to more than once carries its rating on every entry. Should
    // one of them be out of date, it is the one with fewer Stimmen.
    const lokale = new Map();
    for (const {title, rating} of leistungstage) {
        if (rating && rating.count > (lokale.get(title)?.count ?? 0)) {
            lokale.set(title, {title, ...rating});
        }
    }
    return [...lokale.values()]
        .sort((a, b) => b.average - a.average || b.count - a.count || a.title.localeCompare(b.title, "de"))
        .slice(0, BESTENLISTE_PLAETZE);
}

async function initBestenliste() {
    const status = document.getElementById("bestenliste-status");
    let lokale;
    try {
        lokale = rankLokale(await getLeistungstage());
    } catch (error) {
        console.error(error);
        status.textContent = "Die Bewertungen sind gerade nicht erreichbar. Probier es später noch einmal.";
        return;
    }
    if (lokale.length === 0) {
        status.textContent = "Es gibt noch keine Bewertungen.";
        return;
    }

    const table = document.getElementById("bestenliste-tabelle");
    const body = table.querySelector("tbody");
    lokale.forEach(({title, average, count}, index) => {
        const row = body.insertRow();
        for (const value of [index + 1, title, `${average.toLocaleString("de-AT", {minimumFractionDigits: 2})} / 5`, count]) {
            row.insertCell().textContent = value;
        }
    });
    status.hidden = true;
    table.hidden = false;
}

initBestenliste();
