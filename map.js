var ICAL = ICALmodule;

class LeistungsTypen {
    static get LEISTUNGSTAG() {
        return 0;
    }
    static get ZUSATZLEISTUNGSTAG() {
        return 1;
    }
    static get YEARLY_WINNER() {
        return 2;
    }
    static get KONKURRENZLEISTUNGSTAG() {
        return 3;
    }
}
// Google Calendar prefixes every summary with its category ("Leistungstag:
// Goethe Stub'n"). The old spellings stay in the list so historic events that
// were written by Leistungsbot itself still get the right icon. Order matters:
// the specific categories have to win over the plain "Leistungstag".
const LEISTUNGSTAG_KATEGORIEN = [
    [/^Konkurrenz[ -]?Leistungstag:?\s*/i, LeistungsTypen.KONKURRENZLEISTUNGSTAG],
    [/^(?:Leistungstag Zusatztermin|Zusatzleistungstag):?\s*/i, LeistungsTypen.ZUSATZLEISTUNGSTAG],
    [/^(?:Jahres|Abschluss)leistungstag:?\s*/i, LeistungsTypen.YEARLY_WINNER],
    [/^Leistungstag:?\s*/i, LeistungsTypen.LEISTUNGSTAG],
];

class Leistungstag {
    title;
    date;
    position;
    type;
    // {average, count}, or null when nobody has rated the Lokal yet
    rating;

    constructor(title, position, date, rating = null) {
        this.position = position;
        this.rating = rating;
        this.date = date;
        this.type = LeistungsTypen.LEISTUNGSTAG;
        this.title = title;

        for (const [prefix, type] of LEISTUNGSTAG_KATEGORIEN) {
            if (prefix.test(title)) {
                // The icon already says which category it is, so the popup only
                // needs the name of the Lokal.
                this.title = title.replace(prefix, "");
                this.type = type;
                break;
            }
        }
    }
}

// magnification with which the map will start
const zoom = 13;
// co-ordinates
const lat = 48.304918;
const lng = 14.289177;

// Leistungsbot writes the rating of the Lokal into the description of every
// calendar entry, e.g. "Bewertung: 4.25/5 (3 Stimmen)". The spelling is agreed
// on with CalendarSync.description in leistungsbot/leistungs_calendar.py.
const BEWERTUNG = /^Bewertung: (\d(?:\.\d+)?)\/5 \((\d+) /m;

function parseRating(description) {
    const match = BEWERTUNG.exec(description ?? "");
    return match ? {average: parseFloat(match[1]), count: parseInt(match[2], 10)} : null;
}

async function fetchLeistungstage() {
    const data = await fetch('https://ics.leistungstag.beer?locationAsCoords=true')
        .then(async response => {
            if (!response.ok) throw new Error(`calendar feed answered ${response.status}`)
            return ICAL.parse(await response.text())
        })
    const vCalendar = new ICAL.Component(data);
    return vCalendar.getAllSubcomponents("vevent").map(event => {
        // The proxy drops LOCATION for venues it has not geocoded yet, so an
        // event without usable coordinates is expected rather than an error.
        let location = event.getFirstPropertyValue("location") ?? ""
        let [lat, lng] = location.split(" ").map(value => parseFloat(value))
        let position = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null

        let name = event.getFirstPropertyValue("summary")
        let date = event.getFirstPropertyValue("dtstart").toJSDate()
        let rating = parseRating(event.getFirstPropertyValue("description"))
        return new Leistungstag(name, position, date, rating)
    });
}

// The map and the Bestenliste show the same feed, so it is only fetched once.
let leistungstagePromise;
function getLeistungstage() {
    leistungstagePromise ??= fetchLeistungstage();
    return leistungstagePromise;
}

async function initMap() {
    const key = 'D2wVuzUwMjpTJ3uMaTi4';
    const map = L.map("map").setView([lat, lng], zoom);

    const mtLayer = L.maptiler.maptilerLayer({
      apiKey: key,
      style: L.maptiler.MapStyle.BASIC_V2, //optional
    }).addTo(map);

    const leistungstage = (await getLeistungstage()).filter(leistungstag => leistungstag.position)
    // Create the markers.
    const LeafIcon = L.Icon.extend({
        options: {
            iconSize: [50, 25]
        }
    });

    leistungstage.forEach(leistungstag => {
        let beerIcon;
        switch (leistungstag.type) {
            case LeistungsTypen.ZUSATZLEISTUNGSTAG:
                beerIcon = new LeafIcon({iconUrl: 'images/zusatz_beer.svg'});
                break
            case LeistungsTypen.YEARLY_WINNER:
                beerIcon = new LeafIcon({iconUrl: 'images/yearly_beer.svg'});
                beerIcon.options.iconSize = [25, 12.5];
                break
            case LeistungsTypen.KONKURRENZLEISTUNGSTAG:
                beerIcon = new LeafIcon({iconUrl: 'images/konkurrenz_beer.svg'});
                break
            default:
                beerIcon = new LeafIcon({iconUrl: 'images/lt_beer.svg'});
                break
        }
        L.marker(leistungstag.position, {icon: beerIcon}).bindPopup("" +
            `${leistungstag.title}<br>${leistungstag.date.toLocaleDateString()}`
        ).addTo(map);
    });
}

initMap();
