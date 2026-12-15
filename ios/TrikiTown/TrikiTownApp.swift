// TrikiTown para iPhone: la misma web, servida desde dentro de la app (docs/STACK.md, sección 9).
import SwiftUI

@main
struct TrikiTownApp: App {
    @UIApplicationDelegateAdaptor(DelegadoApp.self) private var delegado // avisos del sistema (Avisos.swift)

    var body: some Scene {
        WindowGroup {
            VistaWeb()
                .ignoresSafeArea()
                .background(Color(red: 11 / 255, green: 12 / 255, blue: 15 / 255)) // --bg de tokens.css, mientras carga
                .onOpenURL { Widgets.comun.abre($0) } // toque en un widget (Widgets.swift)
        }
    }
}
