// Ponte tra l'app web e la Live Activity del recupero (nome JavaScript: "Recupero").
// avvia({ inizio, fine, prossimo }) la crea o la aggiorna; ferma() la chiude.
// Tutto avviene sul telefono: niente server, niente notifiche push di Apple.

import Foundation
import Capacitor
import ActivityKit

@objc(RecuperoPlugin)
public class RecuperoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RecuperoPlugin"
    public let jsName = "Recupero"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "avvia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ferma", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disponibile", returnType: CAPPluginReturnPromise),
    ]

    @objc func disponibile(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) {
            call.resolve(["ok": ActivityAuthorizationInfo().areActivitiesEnabled])
        } else {
            call.resolve(["ok": false])
        }
    }

    @objc func avvia(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.resolve(["ok": false]); return }
        let fineMs = call.getDouble("fine") ?? 0
        let inizioMs = call.getDouble("inizio") ?? Date().timeIntervalSince1970 * 1000
        let fine = Date(timeIntervalSince1970: fineMs / 1000)
        guard fine > Date() else { call.resolve(["ok": false]); return }
        let stato = RecuperoAttributi.ContentState(
            inizio: Date(timeIntervalSince1970: min(inizioMs, fineMs - 1000) / 1000),
            fine: fine,
            prossimo: call.getString("prossimo") ?? ""
        )
        let contenuto = ActivityContent(state: stato, staleDate: fine)
        Task {
            let attive = Activity<RecuperoAttributi>.activities
            if let prima = attive.first {
                await prima.update(contenuto)
                for altra in attive.dropFirst() { await altra.end(nil, dismissalPolicy: .immediate) }
                call.resolve(["ok": true])
                return
            }
            do {
                _ = try Activity.request(attributes: RecuperoAttributi(), content: contenuto, pushType: nil)
                call.resolve(["ok": true])
            } catch {
                call.resolve(["ok": false, "errore": error.localizedDescription])
            }
        }
    }

    @objc func ferma(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(); return }
        Task {
            for a in Activity<RecuperoAttributi>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }
}

/// Il controller principale di Capacitor con in più il nostro plugin (i plugin locali si registrano così da Capacitor 6).
class PalestraViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RecuperoPlugin())
    }
}
