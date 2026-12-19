// Puente con los widgets (SPEC 3.23, docs/STACK.md sección 9).
// La web manda por `widgets` un resumen pequeño (src/lib/widgets.js); aquí se guarda en el espacio compartido
// con la extensión (App Group) y se pide a los widgets que se repinten. Al tocar un widget, el sistema abre la app con
// trikitown-widget://abre?grupo=<id>&accion=grupo|gasto|saldos y se lo pasamos a la web con window.__trikiWidget.
import Foundation
import WebKit
import WidgetKit

final class Widgets: NSObject, WKScriptMessageHandler {
    static let comun = Widgets()
    /// El mismo grupo en TrikiTown.entitlements y TrikiTownWidgets.entitlements.
    static let grupoApp = "group.app.trikitown"
    /// Clave del resumen en UserDefaults: la lee TrikiTownWidgets/Datos.swift.
    static let clave = "resumen"
    static let esquema = "trikitown-widget"
    private static let acciones: Set<String> = ["grupo", "gasto", "saldos"]
    private static let maximo = 200_000 // bytes: el resumen tiene que ser pequeño

    weak var web: WKWebView?
    /// La página ha registrado window.__trikiWidget (avisa con { tipo: 'listo' }).
    private var lista = false
    /// Toque en un widget que llegó antes de que la página estuviera lista.
    private var pendiente: (grupo: String, accion: String)?

    func userContentController(_ c: WKUserContentController, didReceive mensaje: WKScriptMessage) {
        guard let m = mensaje.body as? [String: Any], let tipo = m["tipo"] as? String else { return }
        switch tipo {
        case "resumen":
            guard let datos = m["datos"] as? String, datos.utf8.count <= Self.maximo else { return }
            UserDefaults(suiteName: Self.grupoApp)?.set(datos, forKey: Self.clave)
            WidgetCenter.shared.reloadAllTimelines()
        case "listo":
            lista = true
            Actualizador.comun.arrancoBien() // la web ha arrancado: la versión descargada vale (SPEC 3.33)
            entrega()
        default:
            break
        }
    }

    /// La página se va a cargar de nuevo: hasta que vuelva a avisar, los toques se guardan.
    func recargando() { lista = false }

    /// Enlace de un widget. Devuelve si era nuestro.
    @discardableResult
    func abre(_ url: URL) -> Bool {
        guard url.scheme == Self.esquema,
              let partes = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let grupo = partes.queryItems?.first(where: { $0.name == "grupo" })?.value, !grupo.isEmpty
        else { return false }
        let accion = partes.queryItems?.first(where: { $0.name == "accion" })?.value ?? "grupo"
        pendiente = (grupo, Self.acciones.contains(accion) ? accion : "grupo")
        entrega()
        return true
    }

    private func entrega() {
        guard lista, let web, let p = pendiente else { return }
        pendiente = nil
        // Los dos valores van como cadenas JSON: nada de lo que venga en el enlace se ejecuta como código.
        guard let datos = try? JSONSerialization.data(withJSONObject: [p.grupo, p.accion]),
              let args = String(data: datos, encoding: .utf8)
        else { return }
        web.evaluateJavaScript("window.__trikiWidget?.(...\(args))", completionHandler: nil)
    }
}
