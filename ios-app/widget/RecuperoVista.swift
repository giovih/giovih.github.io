// Live Activity del recupero: quanto manca alla prossima serie, sulla schermata di blocco e nella Dynamic Island.
// Quando il tempo finisce (staleDate) mostra "Tocca a te" anche se l'app è chiusa.

import ActivityKit
import WidgetKit
import SwiftUI

private func intervallo(_ s: RecuperoAttributi.ContentState) -> ClosedRange<Date> {
    s.inizio < s.fine ? s.inizio...s.fine : s.fine.addingTimeInterval(-1)...s.fine
}

private struct Rimanente: View {
    let stato: RecuperoAttributi.ContentState
    let finito: Bool
    var dimensione: CGFloat = 40

    var body: some View {
        if finito || stato.fine <= Date() {
            Text("0:00").font(.system(size: dimensione, weight: .bold, design: .rounded)).monospacedDigit()
        } else {
            Text(timerInterval: intervallo(stato), countsDown: true)
                .font(.system(size: dimensione, weight: .bold, design: .rounded)).monospacedDigit()
        }
    }
}

private struct BarraRecupero: View {
    let stato: RecuperoAttributi.ContentState
    let finito: Bool

    var body: some View {
        if finito || stato.fine <= Date() {
            ProgressView(value: 0).tint(verde)
        } else {
            ProgressView(timerInterval: intervallo(stato), countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                .tint(accento)
        }
    }
}

private func sotto(_ s: RecuperoAttributi.ContentState) -> String {
    s.prossimo.isEmpty ? "Prossima serie" : "Poi: \(s.prossimo)"
}

struct VistaRecuperoBlocco: View {
    let stato: RecuperoAttributi.ContentState
    let finito: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(finito ? "TOCCA A TE" : "RECUPERO").font(.system(size: 12, weight: .heavy))
                        .foregroundStyle(finito ? verde : accento)
                    Text(sotto(stato)).font(.system(size: 15, weight: .semibold)).foregroundStyle(Color.white)
                        .lineLimit(1).minimumScaleFactor(0.8)
                }
                Spacer(minLength: 8)
                Rimanente(stato: stato, finito: finito).foregroundStyle(Color.white)
                    .multilineTextAlignment(.trailing).frame(maxWidth: 120, alignment: .trailing)
            }
            BarraRecupero(stato: stato, finito: finito)
        }
        .padding(16)
    }
}

struct RecuperoLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RecuperoAttributi.self) { ctx in
            VistaRecuperoBlocco(stato: ctx.state, finito: ctx.isStale)
                .activityBackgroundTint(Color(red: 0.07, green: 0.08, blue: 0.10))
                .activitySystemActionForegroundColor(Color.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(ctx.isStale ? "TOCCA A TE" : "RECUPERO").font(.system(size: 12, weight: .heavy))
                        .foregroundStyle(ctx.isStale ? verde : accento).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Rimanente(stato: ctx.state, finito: ctx.isStale, dimensione: 28)
                        .multilineTextAlignment(.trailing).frame(maxWidth: 90, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(sotto(ctx.state)).font(.system(size: 14, weight: .semibold)).lineLimit(1)
                        BarraRecupero(stato: ctx.state, finito: ctx.isStale)
                    }
                    .padding(.horizontal, 4)
                }
            } compactLeading: {
                Image(systemName: "timer").foregroundStyle(ctx.isStale ? verde : accento)
            } compactTrailing: {
                Rimanente(stato: ctx.state, finito: ctx.isStale, dimensione: 15)
                    .multilineTextAlignment(.trailing).frame(maxWidth: 48)
            } minimal: {
                Image(systemName: "timer").foregroundStyle(ctx.isStale ? verde : accento)
            }
        }
    }
}
