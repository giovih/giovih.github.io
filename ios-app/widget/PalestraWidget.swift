// Widget di Palestra: allenamento di oggi e calorie e proteine che mancano.
// Con l'account Apple gratuito non ci sono gli App Group, quindi il widget non può leggere i dati dell'app:
// li legge dal salvataggio online (funzione widget_leggi di Supabase) con il codice copiato da Palestra, Altro, Widget.

import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Impostazione del widget (il codice)

struct ImpostaWidget: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Palestra"
    static var description = IntentDescription("Allenamento di oggi e calorie e proteine che mancano.")

    @Parameter(title: "Codice del widget")
    var codice: String?
}

// MARK: - Dati

struct Dati: Codable {
    var g: String?
    var nome: String?
    var sotto: String?
    var fatta: Bool?
    var sett: [String]?
    var settSotto: [String]?
    var kcal: Double?
    var kcalOb: Double?
    var prot: Double?
    var protOb: Double?
}

enum Stato {
    case esempio
    case senzaCodice
    case codiceSbagliato
    case ok(Dati, vecchi: Bool)
    case errore
}

struct Voce: TimelineEntry {
    let date: Date
    let stato: Stato
}

/// Il codice è "P1" + base64url di "indirizzo\nchiave\ncodice".
struct Server {
    let url: URL
    let chiave: String
    let codice: String

    init?(testo: String) {
        var t = testo.trimmingCharacters(in: .whitespacesAndNewlines)
        guard t.hasPrefix("P1") else { return nil }
        t.removeFirst(2)
        t = t.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while t.count % 4 != 0 { t += "=" }
        guard let data = Data(base64Encoded: t), let s = String(data: data, encoding: .utf8) else { return nil }
        let parti = s.components(separatedBy: "\n")
        guard parti.count == 3, let u = URL(string: parti[0]), parti[2].count == 32 else { return nil }
        url = u
        chiave = parti[1]
        codice = parti[2]
    }
}

let memoria = UserDefaults.standard

func carica(_ testo: String?) async -> Stato {
    guard let testo = testo, !testo.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return .senzaCodice }
    guard let server = Server(testo: testo) else { return .codiceSbagliato }
    var req = URLRequest(url: server.url.appendingPathComponent("rest/v1/rpc/widget_leggi"))
    req.httpMethod = "POST"
    req.timeoutInterval = 15
    req.setValue("application/json", forHTTPHeaderField: "Content-Type")
    req.setValue(server.chiave, forHTTPHeaderField: "apikey")
    if server.chiave.hasPrefix("eyJ") { req.setValue("Bearer \(server.chiave)", forHTTPHeaderField: "Authorization") }
    req.httpBody = try? JSONSerialization.data(withJSONObject: ["p_codice": server.codice])
    do {
        let (data, risposta) = try await URLSession.shared.data(for: req)
        guard let http = risposta as? HTTPURLResponse, http.statusCode == 200 else { return daMemoria(server.codice) }
        guard let dati = try? JSONDecoder().decode(Dati.self, from: data) else { return .codiceSbagliato }
        if let copia = try? JSONEncoder().encode(dati) { memoria.set(copia, forKey: "ultimi-" + server.codice) }
        return .ok(dati, vecchi: false)
    } catch {
        return daMemoria(server.codice)
    }
}

/// Senza rete: gli ultimi dati letti.
func daMemoria(_ codice: String) -> Stato {
    if let data = memoria.data(forKey: "ultimi-" + codice), let dati = try? JSONDecoder().decode(Dati.self, from: data) {
        return .ok(dati, vecchi: true)
    }
    return .errore
}

// MARK: - Calcoli per la vista

struct Vista {
    let etichetta: String
    let titolo: String
    let sotto: String
    let kcalMancano: Int
    let protMancano: Int
    let kcalQuota: Double
    let protQuota: Double
}

func oggiIso(_ ora: Date) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.timeZone = TimeZone.current
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: ora)
}

func vista(_ d: Dati, ora: Date) -> Vista {
    let diOggi = d.g == oggiIso(ora)
    var nome = d.nome ?? ""
    var sotto = d.sotto ?? ""
    var fatta = d.fatta ?? false
    if !diOggi {
        // l'app non è stata aperta oggi: l'allenamento lo prendo dalla settimana, il cibo riparte da zero
        let i = (Calendar(identifier: .gregorian).component(.weekday, from: ora) + 5) % 7 // lunedì = 0
        let sett = d.sett ?? []
        let settSotto = d.settSotto ?? []
        nome = sett.count == 7 ? sett[i] : ""
        sotto = settSotto.count == 7 ? settSotto[i] : ""
        fatta = false
    }
    let kcal = diOggi ? (d.kcal ?? 0) : 0
    let prot = diOggi ? (d.prot ?? 0) : 0
    let kcalOb = max(1, d.kcalOb ?? 3000)
    let protOb = max(1, d.protOb ?? 130)
    let etichetta = nome.isEmpty ? "RIPOSO" : (fatta ? "FATTO" : "OGGI")
    return Vista(
        etichetta: etichetta,
        titolo: nome.isEmpty ? "Giorno di riposo" : nome,
        sotto: nome.isEmpty ? "Recupera e mangia bene" : sotto,
        kcalMancano: max(0, Int((kcalOb - kcal).rounded())),
        protMancano: max(0, Int((protOb - prot).rounded())),
        kcalQuota: min(1, kcal / kcalOb),
        protQuota: min(1, prot / protOb)
    )
}

func numero(_ n: Int) -> String {
    let f = NumberFormatter()
    f.numberStyle = .decimal
    f.locale = Locale(identifier: "it_IT")
    return f.string(from: NSNumber(value: n)) ?? String(n)
}

let esempio = Dati(g: nil, nome: "Upper B", sotto: "Volume petto e schiena", fatta: false,
                   sett: ["Upper B", "Upper B", "Upper B", "Upper B", "Upper B", "Upper B", "Upper B"],
                   settSotto: ["Volume petto e schiena", "Volume petto e schiena", "Volume petto e schiena", "Volume petto e schiena",
                               "Volume petto e schiena", "Volume petto e schiena", "Volume petto e schiena"],
                   kcal: 1650, kcalOb: 3000, prot: 82, protOb: 130)

// MARK: - Aggiornamento

struct Fornitore: AppIntentTimelineProvider {
    typealias Entry = Voce
    typealias Intent = ImpostaWidget

    func placeholder(in context: Context) -> Voce {
        Voce(date: Date(), stato: .esempio)
    }

    func snapshot(for configuration: ImpostaWidget, in context: Context) async -> Voce {
        if context.isPreview { return Voce(date: Date(), stato: .esempio) }
        return Voce(date: Date(), stato: await carica(configuration.codice))
    }

    func timeline(for configuration: ImpostaWidget, in context: Context) async -> Timeline<Voce> {
        let ora = Date()
        let stato = await carica(configuration.codice)
        // a mezzanotte il cibo riparte da zero: aggiungo una voce per il giorno dopo
        let domani = Calendar.current.startOfDay(for: ora.addingTimeInterval(86400))
        let prossimo = min(ora.addingTimeInterval(30 * 60), domani)
        var voci = [Voce(date: ora, stato: stato)]
        if prossimo == domani { voci.append(Voce(date: domani.addingTimeInterval(1), stato: stato)) }
        return Timeline(entries: voci, policy: .after(prossimo))
    }
}

// MARK: - Grafica

let accento = Color(red: 0.24, green: 0.55, blue: 1.0)
let verde = Color(red: 0.36, green: 0.77, blue: 0.71)
let sfondo = LinearGradient(colors: [Color(red: 0.10, green: 0.11, blue: 0.14), Color(red: 0.04, green: 0.04, blue: 0.05)],
                            startPoint: .top, endPoint: .bottom)

struct Barra: View {
    let valore: Double
    let colore: Color
    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.14))
                Capsule().fill(colore).frame(width: max(6, g.size.width * valore))
            }
        }
        .frame(height: 6)
    }
}

struct RigaMacro: View {
    let valore: String
    let unita: String
    let quota: Double
    let colore: Color
    var grande = false
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(alignment: .firstTextBaseline, spacing: 3) {
                Text(valore).font(.system(size: grande ? 20 : 16, weight: .bold, design: .rounded)).foregroundStyle(Color.white)
                Text(unita).font(.system(size: 11, weight: .medium)).foregroundStyle(Color.white.opacity(0.6)).lineLimit(1)
            }
            Barra(valore: quota, colore: colore)
        }
    }
}

struct Messaggio: View {
    let titolo: String
    let testo: String
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(titolo).font(.system(size: 14, weight: .bold)).foregroundStyle(Color.white)
            Text(testo).font(.system(size: 11)).foregroundStyle(Color.white.opacity(0.7)).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct VistaWidget: View {
    @Environment(\.widgetFamily) var famiglia
    let voce: Voce

    var body: some View {
        contenuto
            .containerBackground(for: .widget) {
                if famiglia == .accessoryRectangular { Color.clear } else { sfondo }
            }
    }

    @ViewBuilder var contenuto: some View {
        switch voce.stato {
        case .esempio:
            schermata(vista(esempio, ora: voce.date), vecchi: false)
        case .ok(let d, let vecchi):
            schermata(vista(d, ora: voce.date), vecchi: vecchi)
        case .senzaCodice:
            if famiglia == .accessoryRectangular {
                Text("Palestra: incolla il codice del widget").font(.caption)
            } else {
                Messaggio(titolo: "Palestra", testo: "Tieni premuto, Modifica widget e incolla il codice che trovi in Palestra, Altro, Widget.")
            }
        case .codiceSbagliato:
            if famiglia == .accessoryRectangular {
                Text("Codice del widget non valido").font(.caption)
            } else {
                Messaggio(titolo: "Codice non valido", testo: "Copia di nuovo il codice da Palestra, Altro, Widget e incollalo in Modifica widget.")
            }
        case .errore:
            if famiglia == .accessoryRectangular {
                Text("Palestra: niente rete").font(.caption)
            } else {
                Messaggio(titolo: "Niente rete", testo: "Riprovo tra poco.")
            }
        }
    }

    @ViewBuilder func schermata(_ v: Vista, vecchi: Bool) -> some View {
        switch famiglia {
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                Text(v.titolo).font(.headline).lineLimit(1)
                Text("\(numero(v.kcalMancano)) kcal").font(.caption).lineLimit(1)
                Text("\(v.protMancano) g proteine").font(.caption).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        case .systemMedium:
            HStack(alignment: .top, spacing: 14) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(v.etichetta).font(.system(size: 11, weight: .heavy)).foregroundStyle(v.etichetta == "FATTO" ? verde : accento)
                    Text(v.titolo).font(.system(size: 18, weight: .bold)).foregroundStyle(Color.white).lineLimit(2).minimumScaleFactor(0.8)
                    Text(v.sotto).font(.system(size: 12)).foregroundStyle(Color.white.opacity(0.65)).lineLimit(2)
                    Spacer(minLength: 0)
                    if vecchi { Text("Senza rete").font(.system(size: 10)).foregroundStyle(Color.white.opacity(0.5)) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(alignment: .leading, spacing: 10) {
                    Text("MANCANO").font(.system(size: 11, weight: .heavy)).foregroundStyle(Color.white.opacity(0.5))
                    RigaMacro(valore: numero(v.kcalMancano), unita: "kcal", quota: v.kcalQuota, colore: accento, grande: true)
                    RigaMacro(valore: "\(v.protMancano)", unita: "g proteine", quota: v.protQuota, colore: verde, grande: true)
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        default:
            VStack(alignment: .leading, spacing: 3) {
                Text(v.etichetta).font(.system(size: 10, weight: .heavy)).foregroundStyle(v.etichetta == "FATTO" ? verde : accento)
                Text(v.titolo).font(.system(size: 15, weight: .bold)).foregroundStyle(Color.white).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 4)
                Text(vecchi ? "MANCANO (senza rete)" : "MANCANO").font(.system(size: 9, weight: .heavy)).foregroundStyle(Color.white.opacity(0.5))
                RigaMacro(valore: numero(v.kcalMancano), unita: "kcal", quota: v.kcalQuota, colore: accento)
                RigaMacro(valore: "\(v.protMancano)", unita: "g prot.", quota: v.protQuota, colore: verde)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

// MARK: - Il widget

struct PalestraWidget: Widget {
    let kind = "PalestraWidget"

    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: ImpostaWidget.self, provider: Fornitore()) { voce in
            VistaWidget(voce: voce)
        }
        .configurationDisplayName("Palestra")
        .description("Allenamento di oggi e calorie e proteine che mancano.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

@main
struct PalestraWidgetBundle: WidgetBundle {
    var body: some Widget {
        PalestraWidget()
        RecuperoLiveActivity()
    }
}
