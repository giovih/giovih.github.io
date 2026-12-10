// Dati della Live Activity del recupero tra le serie (schermata di blocco e Dynamic Island).
// Questo file entra sia nell'app sia nel widget: tutti e due devono conoscere la stessa struttura.
// Il conto alla rovescia lo fa iOS da solo (Text con timerInterval): l'app non deve aggiornarlo ogni secondo.

import ActivityKit
import Foundation

@available(iOS 16.1, *)
struct RecuperoAttributi: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var inizio: Date
        var fine: Date
        var prossimo: String
    }
}
